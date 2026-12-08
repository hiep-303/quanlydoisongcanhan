const { queryAll, queryOne, execute } = require('../config/db');

async function getTransactions(req, res) {
  try {
    const userId = req.user.id;
    const { type, category, startDate, endDate, search, limit = 100, page = 1 } = req.query;

    let sql = 'SELECT * FROM transactions WHERE user_id = ?';
    const params = [userId];

    if (type && type !== 'all') {
      sql += ' AND type = ?';
      params.push(type);
    }
    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (startDate) {
      sql += ' AND date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      sql += ' AND date <= ?';
      params.push(endDate);
    }
    if (search) {
      sql += ' AND (notes ILIKE ? OR category ILIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY date DESC, created_at DESC';

    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    sql += ` LIMIT ${parseInt(limit, 10)} OFFSET ${offset}`;

    const transactions = await queryAll(sql, params);
    return res.json({ success: true, data: transactions });
  } catch (err) {
    console.error('Lỗi getTransactions:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tải danh sách giao dịch.' });
  }
}

async function createTransaction(req, res) {
  try {
    const userId = req.user.id;
    const { type, amount, category, date, notes, payment_method = 'Tiền mặt' } = req.body;

    if (!type || !['income', 'expense', 'transfer'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Loại giao dịch phải là thu (income), chi (expense) hoặc chuyển quỹ (transfer).' });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Số tiền phải là số dương hợp lệ lớn hơn 0.' });
    }

    if (!category || !category.trim()) {
      return res.status(400).json({ success: false, message: 'Danh mục chi tiêu/thu nhập không được để trống.' });
    }

    const txDate = date || new Date().toISOString().split('T')[0];
    const txId = 'tx_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const now = new Date().toISOString();

    await execute(`
      INSERT INTO transactions (id, user_id, type, amount, category, date, notes, payment_method, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [txId, userId, type, numAmount, category.trim(), txDate, notes || '', payment_method, now, now]);

    // Update user balance (net worth)
    if (type === 'income') {
      await execute('UPDATE users SET balance = COALESCE(balance, 0) + ? WHERE id = ?', [numAmount, userId]);
    } else if (type === 'expense') {
      await execute('UPDATE users SET balance = COALESCE(balance, 0) - ? WHERE id = ?', [numAmount, userId]);
    }

    // Check budget alert if this is an expense
    if (type === 'expense') {
      const monthYear = txDate.substring(0, 7);
      const budget = await queryOne(`
        SELECT * FROM budgets WHERE user_id = ? AND category = ? AND month_year = ?
      `, [userId, category.trim(), monthYear]);

      if (budget) {
        const spentRow = await queryOne(`
          SELECT COALESCE(SUM(amount), 0) as total FROM transactions
          WHERE user_id = ? AND type = 'expense' AND category = ? AND TO_CHAR(date, 'YYYY-MM') = ?
        `, [userId, category.trim(), monthYear]);
        const spent = spentRow?.total || 0;

        const ratio = (spent / budget.monthly_limit) * 100;
        if (ratio >= budget.alert_threshold) {
          const isOver = ratio > 100;
          const notifTitle = isOver ? `Cảnh báo vượt ngân sách: ${category}` : `Cảnh báo gần chạm hạn mức: ${category}`;
          const notifMsg = `Hạng mục "${category}" trong tháng ${monthYear} đã chi ${spent.toLocaleString('vi-VN')} đ / ${budget.monthly_limit.toLocaleString('vi-VN')} đ (${Math.round(ratio)}%).`;
          
          await execute(`
            INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at)
            VALUES (?, ?, 'finance', ?, ?, '/finance', FALSE, ?)
          `, ['notif_bdg_' + Date.now(), userId, notifTitle, notifMsg, now]);
        }
      }
    }

    const created = await queryOne('SELECT * FROM transactions WHERE id = ?', [txId]);
    return res.status(201).json({ success: true, message: 'Thêm giao dịch thành công!', data: created });
  } catch (err) {
    console.error('Lỗi createTransaction:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tạo giao dịch.' });
  }
}

async function updateTransaction(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const existing = await queryOne('SELECT * FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch.' });
    }

    const { type, amount, category, date, notes, payment_method } = req.body;
    let numAmount = amount !== undefined ? parseFloat(amount) : existing.amount;
    if (amount !== undefined && (isNaN(numAmount) || numAmount <= 0)) {
      return res.status(400).json({ success: false, message: 'Số tiền phải là số dương hợp lệ.' });
    }

    const finalType = type || existing.type;
    // Revert old effect then apply new effect
    let delta = 0;
    if (existing.type === 'income') delta -= existing.amount;
    else if (existing.type === 'expense') delta += existing.amount;

    if (finalType === 'income') delta += numAmount;
    else if (finalType === 'expense') delta -= numAmount;

    if (delta !== 0) {
      await execute('UPDATE users SET balance = COALESCE(balance, 0) + ? WHERE id = ?', [delta, userId]);
    }

    const now = new Date().toISOString();

    await execute(`
      UPDATE transactions SET
        type = COALESCE(?, type),
        amount = ?,
        category = COALESCE(?, category),
        date = COALESCE(?, date),
        notes = COALESCE(?, notes),
        payment_method = COALESCE(?, payment_method),
        updated_at = ?
      WHERE id = ? AND user_id = ?
    `, [
      type || null,
      numAmount,
      category ? category.trim() : null,
      date || null,
      notes !== undefined ? notes : null,
      payment_method || null,
      now,
      id,
      userId
    ]);

    const updated = await queryOne('SELECT * FROM transactions WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Cập nhật giao dịch thành công!', data: updated });
  } catch (err) {
    console.error('Lỗi updateTransaction:', err);
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật giao dịch.' });
  }
}

async function deleteTransaction(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const existing = await queryOne('SELECT id, type, amount FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch.' });
    }

    if (existing.type === 'income') {
      await execute('UPDATE users SET balance = COALESCE(balance, 0) - ? WHERE id = ?', [existing.amount, userId]);
    } else if (existing.type === 'expense') {
      await execute('UPDATE users SET balance = COALESCE(balance, 0) + ? WHERE id = ?', [existing.amount, userId]);
    }

    await execute('DELETE FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);
    return res.json({ success: true, message: 'Đã xóa giao dịch thành công.' });
  } catch (err) {
    console.error('Lỗi deleteTransaction:', err);
    return res.status(500).json({ success: false, message: 'Lỗi xóa giao dịch.' });
  }
}

async function getBudgets(req, res) {
  try {
    const userId = req.user.id;
    const { monthYear } = req.query;
    const targetMonth = monthYear || new Date().toISOString().substring(0, 7);

    const budgets = await queryAll(`
      SELECT * FROM budgets WHERE user_id = ? AND month_year = ?
      ORDER BY category ASC
    `, [userId, targetMonth]);

    // Attach actual spent amount for each budget category
    const result = await Promise.all(budgets.map(async b => {
      const spentRow = await queryOne(`
        SELECT COALESCE(SUM(amount), 0) as spent FROM transactions
        WHERE user_id = ? AND type = 'expense' AND category = ? AND TO_CHAR(date, 'YYYY-MM') = ?
      `, [userId, b.category, targetMonth]);

      const spent = spentRow && spentRow.spent ? spentRow.spent : 0;
      const percentage = Math.round((spent / b.monthly_limit) * 100);

      return {
        ...b,
        spent,
        remaining: Math.max(0, b.monthly_limit - spent),
        percentage,
        is_exceeded: spent > b.monthly_limit
      };
    }));

    return res.json({ success: true, data: result, monthYear: targetMonth });
  } catch (err) {
    console.error('Lỗi getBudgets:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tải ngân sách.' });
  }
}

async function setBudget(req, res) {
  try {
    const userId = req.user.id;
    const { category, monthly_limit, month_year, alert_threshold = 80.0 } = req.body;

    if (!category || !monthly_limit || !month_year) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp danh mục, hạn mức và tháng (YYYY-MM).' });
    }

    const limit = parseFloat(monthly_limit);
    if (isNaN(limit) || limit <= 0) {
      return res.status(400).json({ success: false, message: 'Hạn mức ngân sách phải lớn hơn 0.' });
    }

    const existing = await queryOne(`
      SELECT id FROM budgets WHERE user_id = ? AND category = ? AND month_year = ?
    `, [userId, category.trim(), month_year]);

    const now = new Date().toISOString();

    if (existing) {
      await execute(`
        UPDATE budgets SET monthly_limit = ?, alert_threshold = ?, updated_at = ?
        WHERE id = ?
      `, [limit, alert_threshold, now, existing.id]);
    } else {
      const budgetId = 'bdg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
      await execute(`
        INSERT INTO budgets (id, user_id, category, monthly_limit, month_year, alert_threshold, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [budgetId, userId, category.trim(), limit, month_year, alert_threshold, now, now]);
    }

    return res.json({ success: true, message: 'Cập nhật ngân sách thành công!' });
  } catch (err) {
    console.error('Lỗi setBudget:', err);
    return res.status(500).json({ success: false, message: 'Lỗi thiết lập ngân sách.' });
  }
}

async function deleteBudget(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    await execute('DELETE FROM budgets WHERE id = ? AND user_id = ?', [id, userId]);
    return res.json({ success: true, message: 'Đã xóa ngân sách.' });
  } catch (err) {
    console.error('Lỗi deleteBudget:', err);
    return res.status(500).json({ success: false, message: 'Lỗi xóa ngân sách.' });
  }
}

async function getFinanceAnalytics(req, res) {
  try {
    const userId = req.user.id;
    const { monthYear } = req.query;
    const currentMonth = monthYear || new Date().toISOString().substring(0, 7);

    // Total income and expense in selected month
    const incomeRow = await queryOne(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions
      WHERE user_id = ? AND type = 'income' AND TO_CHAR(date, 'YYYY-MM') = ?
    `, [userId, currentMonth]);
    const totalIncome = incomeRow && incomeRow.total ? incomeRow.total : 0;

    const expenseRow = await queryOne(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions
      WHERE user_id = ? AND type = 'expense' AND TO_CHAR(date, 'YYYY-MM') = ?
    `, [userId, currentMonth]);
    const totalExpense = expenseRow && expenseRow.total ? expenseRow.total : 0;

    const netSavings = totalIncome - totalExpense;

    // All-time income and expense for Net Worth (Tài sản ròng)
    const allIncomeRow = await queryOne(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions
      WHERE user_id = ? AND type = 'income'
    `, [userId]);
    const allTimeIncome = allIncomeRow && allIncomeRow.total ? allIncomeRow.total : 0;

    const allExpenseRow = await queryOne(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions
      WHERE user_id = ? AND type = 'expense'
    `, [userId]);
    const allTimeExpense = allExpenseRow && allExpenseRow.total ? allExpenseRow.total : 0;

    // Net Worth (Tài sản ròng) computed directly from authentic user transactions
    const netWorth = allTimeIncome - allTimeExpense;

    // Expenses by category
    const categoryBreakdown = await queryAll(`
      SELECT category, SUM(amount) as total FROM transactions
      WHERE user_id = ? AND type = 'expense' AND TO_CHAR(date, 'YYYY-MM') = ?
      GROUP BY category
      ORDER BY total DESC
    `, [userId, currentMonth]);

    // Monthly trend for the last 6 months
    const monthlyTrends = await queryAll(`
      SELECT 
        TO_CHAR(date, 'YYYY-MM') as month,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
      FROM transactions
      WHERE user_id = ? AND date >= CURRENT_DATE - INTERVAL '6 months'
      GROUP BY TO_CHAR(date, 'YYYY-MM')
      ORDER BY month ASC
    `, [userId]);

    return res.json({
      success: true,
      data: {
        currentMonth,
        totalIncome,
        totalExpense,
        netSavings,
        allTimeIncome,
        allTimeExpense,
        netWorth,
        categoryBreakdown,
        monthlyTrends
      }
    });
  } catch (err) {
    console.error('Lỗi getFinanceAnalytics:', err);
    return res.status(500).json({ success: false, message: 'Lỗi phân tích tài chính.' });
  }
}

function getCalendarWeeksForMonth(year, month) {
  const y = parseInt(year, 10);
  const m = parseInt(month, 10);
  const daysInMonth = new Date(y, m, 0).getDate();
  const dayNamesVi = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayShortVi = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const weeks = [];
  let currentStartDay = 1;
  let weekIndex = 1;

  while (currentStartDay <= daysInMonth) {
    const startDateObj = new Date(y, m - 1, currentStartDay);
    const startDayOfWeek = startDateObj.getDay(); // 0: CN, 1: T2, ..., 6: T7
    const daysUntilSunday = startDayOfWeek === 0 ? 0 : 7 - startDayOfWeek;
    const currentEndDay = Math.min(daysInMonth, currentStartDay + daysUntilSunday);
    const endDateObj = new Date(y, m - 1, currentEndDay);
    const endDayOfWeek = endDateObj.getDay();
    const daysCount = currentEndDay - currentStartDay + 1;

    const startStr = `${y}-${String(m).padStart(2, '0')}-${String(currentStartDay).padStart(2, '0')}`;
    const endStr = `${y}-${String(m).padStart(2, '0')}-${String(currentEndDay).padStart(2, '0')}`;
    const dateRange = `${String(currentStartDay).padStart(2, '0')}/${String(m).padStart(2, '0')} (${dayShortVi[startDayOfWeek]}) - ${String(currentEndDay).padStart(2, '0')}/${String(m).padStart(2, '0')} (${dayShortVi[endDayOfWeek]})`;

    weeks.push({
      weekNumber: weekIndex,
      label: `Tuần ${weekIndex}`,
      startDay: currentStartDay,
      endDay: currentEndDay,
      startDate: startStr,
      endDate: endStr,
      daysCount,
      dateRange,
      startDayName: dayNamesVi[startDayOfWeek],
      endDayName: dayNamesVi[endDayOfWeek],
      startDayShort: dayShortVi[startDayOfWeek],
      endDayShort: dayShortVi[endDayOfWeek]
    });

    currentStartDay = currentEndDay + 1;
    weekIndex++;
  }

  return { daysInMonth, weeks };
}

async function getAnnualFinanceAnalytics(req, res) {
  try {
    const userId = req.user.id;
    const targetYear = parseInt(req.query.year, 10) || new Date().getFullYear();

    const txs = await queryAll(`
      SELECT 
        id, type, amount, category, date, notes, payment_method, created_at,
        TO_CHAR(date, 'MM') as month_str,
        EXTRACT(MONTH FROM date)::INTEGER as month_num,
        EXTRACT(DAY FROM date)::INTEGER as day_num
      FROM transactions
      WHERE user_id = ? AND EXTRACT(YEAR FROM date)::INTEGER = ?
      ORDER BY date ASC, created_at ASC
    `, [userId, targetYear]);

    const budgets = await queryAll(`
      SELECT id, category, monthly_limit, month_year, alert_threshold
      FROM budgets
      WHERE user_id = ? AND LEFT(month_year, 4) = ?
    `, [userId, String(targetYear)]);

    const now = new Date();
    const currentYearNow = now.getFullYear();
    const currentMonthNow = now.getMonth() + 1;
    const currentDayNow = now.getDate();

    let annualIncome = 0;
    let annualExpense = 0;
    const months = [];
    const deficitAlerts = [];
    const overspentWeeks = [];

    for (let m = 1; m <= 12; m++) {
      const monthStr = `${targetYear}-${String(m).padStart(2, '0')}`;
      const monthLabel = `Tháng ${m}`;
      const monthTxs = txs.filter(t => t.month_num === m);

      const income = monthTxs
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

      const expense = monthTxs
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

      annualIncome += income;
      annualExpense += expense;

      const net = income - expense;
      const status = net >= 0 ? 'surplus' : 'deficit'; // Dư hoặc Thiếu

      // Budgets for this month
      const monthBudgets = budgets.filter(b => b.month_year === monthStr);
      const totalBudgetLimit = monthBudgets.reduce((sum, b) => sum + (parseFloat(b.monthly_limit) || 0), 0);
      const isOverBudget = totalBudgetLimit > 0 && expense > totalBudgetLimit;
      const budgetRemaining = totalBudgetLimit > 0 ? totalBudgetLimit - expense : null;

      // Group month expenses by category
      const categoryMap = {};
      monthTxs.filter(t => t.type === 'expense').forEach(t => {
        categoryMap[t.category] = (categoryMap[t.category] || 0) + (parseFloat(t.amount) || 0);
      });
      const topExpenseCategories = Object.entries(categoryMap)
        .map(([category, amount]) => ({
          category,
          amount,
          percentage: expense > 0 ? parseFloat(((amount / expense) * 100).toFixed(1)) : 0
        }))
        .sort((a, b) => b.amount - a.amount);

      // Real calendar weeks and dynamic daily budget allocation
      const { daysInMonth, weeks: calendarWeeks } = getCalendarWeeksForMonth(targetYear, m);

      // Ngân sách theo ngày: tính từ hạn mức ngân sách tháng hoặc thu nhập tháng
      const dailyBudget = totalBudgetLimit > 0 
        ? Math.round(totalBudgetLimit / daysInMonth) 
        : (income > 0 ? Math.round(income / daysInMonth) : 0);

      const isCurrentYearAndMonth = (targetYear === currentYearNow && m === currentMonthNow);

      const weeks = calendarWeeks.map(w => {
        const wTxs = monthTxs.filter(t => t.type === 'expense' && t.day_num >= w.startDay && t.day_num <= w.endDay);
        const wIncomeTxs = monthTxs.filter(t => t.type === 'income' && t.day_num >= w.startDay && t.day_num <= w.endDay);
        const wExpense = wTxs.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
        const wIncome = wIncomeTxs.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

        // Định mức tuần = Ngân sách ngày * Số ngày thực tế của tuần theo lịch
        const weeklyBenchmark = Math.round(dailyBudget * w.daysCount);

        const wCatMap = {};
        wTxs.forEach(t => {
          wCatMap[t.category] = (wCatMap[t.category] || 0) + (parseFloat(t.amount) || 0);
        });
        const wTopCategories = Object.entries(wCatMap)
          .map(([cat, amt]) => ({
            category: cat,
            amount: amt,
            percentage: wExpense > 0 ? parseFloat(((amt / wExpense) * 100).toFixed(1)) : 0
          }))
          .sort((a, b) => b.amount - a.amount);

        let wDifference = null;
        let wStatus = 'balanced';
        if (weeklyBenchmark > 0) {
          wDifference = weeklyBenchmark - wExpense;
          wStatus = wExpense <= weeklyBenchmark ? 'surplus' : 'deficit';
        } else if (wIncome > 0) {
          wDifference = wIncome - wExpense;
          wStatus = wIncome >= wExpense ? 'surplus' : 'deficit';
        } else if (wExpense > 0) {
          wStatus = 'spent';
        }

        // Phân tích chi tiêu chi tiết theo từng ngày và thời điểm phát sinh giao dịch
        const dayShortVi = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const dayNamesVi = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
        const dailyBreakdown = [];
        let peakDay = null;

        for (let d = w.startDay; d <= w.endDay; d++) {
          const dObj = new Date(targetYear, m - 1, d);
          const dDayOfWeek = dObj.getDay();
          const dayDateStr = `${targetYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const dayExpenseTxs = wTxs.filter(t => t.day_num === d);
          const dayIncomeTxs = wIncomeTxs.filter(t => t.day_num === d);
          const dayExp = dayExpenseTxs.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
          const dayInc = dayIncomeTxs.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);

          const dayTransactions = [...dayExpenseTxs, ...dayIncomeTxs].map(t => {
            let timeStr = '';
            if (t.created_at) {
              try {
                const dateParsed = new Date(t.created_at);
                if (!isNaN(dateParsed.getTime())) {
                  timeStr = dateParsed.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                }
              } catch (e) {}
            }
            return {
              id: t.id,
              type: t.type,
              amount: parseFloat(t.amount) || 0,
              category: t.category,
              notes: t.notes || '',
              payment_method: t.payment_method || 'Tiền mặt',
              timeStr: timeStr || 'Trong ngày',
              date: t.date,
              createdAt: t.created_at
            };
          });

          const isOverDaily = dailyBudget > 0 && dayExp > dailyBudget;
          const dayStatus = dailyBudget > 0
            ? (dayExp > dailyBudget ? 'deficit' : (dayExp > 0 ? 'surplus' : 'idle'))
            : (dayExp > 0 ? 'spent' : 'idle');

          const dayData = {
            dayNum: d,
            date: dayDateStr,
            dayOfWeekShort: dayShortVi[dDayOfWeek],
            dayOfWeekName: dayNamesVi[dDayOfWeek],
            expense: dayExp,
            income: dayInc,
            dailyBudget,
            status: dayStatus,
            isOverDaily,
            txCount: dayTransactions.length,
            transactions: dayTransactions
          };

          dailyBreakdown.push(dayData);

          if (!peakDay || dayExp > peakDay.expense) {
            peakDay = {
              dayNum: d,
              date: dayDateStr,
              dayOfWeekName: dayNamesVi[dDayOfWeek],
              dayOfWeekShort: dayShortVi[dDayOfWeek],
              expense: dayExp,
              topCategory: dayExpenseTxs[0]?.category || 'Khác'
            };
          }
        }

        // Kiểm soát tiến độ tuần thực tế nếu thời gian hiện tại nằm trong tuần này
        const isCurrentWeek = isCurrentYearAndMonth && currentDayNow >= w.startDay && currentDayNow <= w.endDay;
        let currentWeekProgress = null;
        if (isCurrentWeek) {
          const elapsedDays = currentDayNow - w.startDay + 1;
          const remainingDays = Math.max(0, w.endDay - currentDayNow);
          const elapsedBenchmark = Math.round(dailyBudget * elapsedDays);
          const remainingBudget = Math.max(0, weeklyBenchmark - wExpense);
          const suggestedDailyLimit = remainingDays > 0 ? Math.round(remainingBudget / remainingDays) : 0;
          const paceStatus = (elapsedBenchmark > 0 && wExpense > elapsedBenchmark) ? 'overpace' : 'good';

          currentWeekProgress = {
            today: currentDayNow,
            elapsedDays,
            remainingDays,
            elapsedBenchmark,
            remainingBudget,
            suggestedDailyLimit,
            paceStatus
          };
        }

        if (wStatus === 'deficit') {
          overspentWeeks.push({
            month: m,
            monthLabel,
            label: w.label || `Tuần ${w.weekNumber}`,
            weekNumber: w.weekNumber,
            dateRange: w.dateRange,
            daysCount: w.daysCount,
            expense: wExpense,
            benchmark: weeklyBenchmark,
            dailyBudget,
            overAmount: Math.abs(wDifference),
            topCategory: wTopCategories[0] ? wTopCategories[0].category : 'Chi tiêu chung'
          });
        }

        return {
          weekNumber: w.weekNumber,
          label: w.label,
          startDay: w.startDay,
          endDay: w.endDay,
          startDate: w.startDate,
          endDate: w.endDate,
          daysCount: w.daysCount,
          dateRange: w.dateRange,
          startDayName: w.startDayName,
          endDayName: w.endDayName,
          startDayShort: w.startDayShort,
          endDayShort: w.endDayShort,
          expense: wExpense,
          income: wIncome,
          dailyBudget,
          benchmark: weeklyBenchmark,
          difference: wDifference,
          status: wStatus,
          topCategories: wTopCategories,
          txCount: wTxs.length,
          peakDay: peakDay && peakDay.expense > 0 ? peakDay : null,
          dailyBreakdown,
          isCurrentWeek,
          currentWeekProgress
        };
      });

      if (status === 'deficit' && expense > 0) {
        deficitAlerts.push({
          month: m,
          monthLabel,
          income,
          expense,
          deficitAmount: Math.abs(net),
          topCategory: topExpenseCategories[0] ? topExpenseCategories[0].category : 'Chi tiêu chung'
        });
      }

      months.push({
        month: m,
        monthStr,
        label: monthLabel,
        daysInMonth,
        dailyBudget,
        income,
        expense,
        net,
        status,
        budgetLimit: totalBudgetLimit,
        isOverBudget,
        budgetRemaining,
        topExpenseCategories,
        weeks,
        txCount: monthTxs.length
      });
    }

    const annualNet = annualIncome - annualExpense;
    const annualStatus = annualNet >= 0 ? 'surplus' : 'deficit';
    const annualSavingsRate = annualIncome > 0 ? parseFloat(((annualNet / annualIncome) * 100).toFixed(1)) : 0;

    const annualCatMap = {};
    txs.filter(t => t.type === 'expense').forEach(t => {
      annualCatMap[t.category] = (annualCatMap[t.category] || 0) + (parseFloat(t.amount) || 0);
    });
    const annualCategories = Object.entries(annualCatMap)
      .map(([cat, amt]) => ({
        category: cat,
        amount: amt,
        percentage: annualExpense > 0 ? parseFloat(((amt / annualExpense) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.amount - a.amount);

    const activeMonths = months.filter(m => m.income > 0 || m.expense > 0);
    const surplusMonthsCount = activeMonths.filter(m => m.status === 'surplus').length;
    const deficitMonthsCount = activeMonths.filter(m => m.status === 'deficit').length;

    let highestExpenseMonth = null;
    let highestIncomeMonth = null;
    if (activeMonths.length > 0) {
      highestExpenseMonth = [...activeMonths].sort((a, b) => b.expense - a.expense)[0];
      highestIncomeMonth = [...activeMonths].sort((a, b) => b.income - a.income)[0];
    }

    const recommendations = [];
    if (deficitAlerts.length > 0) {
      const highestDeficit = [...deficitAlerts].sort((a, b) => b.deficitAmount - a.deficitAmount)[0];
      recommendations.push(
        `${highestDeficit.monthLabel} thâm hụt lớn nhất (-${highestDeficit.deficitAmount.toLocaleString('vi-VN')} đ, chủ yếu "${highestDeficit.topCategory}"). Cần siết chi tiêu.`
      );
    }
    if (overspentWeeks.length > 0) {
      const topWeek = overspentWeeks[0];
      recommendations.push(
        `${overspentWeeks.length} tuần vượt định mức (điển hình ${topWeek.label} ${topWeek.monthLabel}: ${topWeek.expense.toLocaleString('vi-VN')} đ). Cần giảm 15-20% tuần tới.`
      );
    }
    if (annualCategories.length > 0 && annualCategories[0].percentage > 35) {
      recommendations.push(
        `"${annualCategories[0].category}" chiếm ${annualCategories[0].percentage}% tổng chi (${annualCategories[0].amount.toLocaleString('vi-VN')} đ). Hãy đặt hạn mức.`
      );
    }
    if (annualStatus === 'surplus' && annualIncome > 0) {
      recommendations.push(
        `Thặng dư cả năm: +${annualNet.toLocaleString('vi-VN')} đ (Tích lũy ${annualSavingsRate}%). Có thể trích vào quỹ khẩn cấp/đầu tư.`
      );
    }

    return res.json({
      success: true,
      data: {
        year: targetYear,
        summary: {
          totalIncome: annualIncome,
          totalExpense: annualExpense,
          netSavings: annualNet,
          status: annualStatus,
          savingsRate: annualSavingsRate,
          averageMonthlyIncome: Math.round(annualIncome / 12),
          averageMonthlyExpense: Math.round(annualExpense / 12),
          surplusMonthsCount,
          deficitMonthsCount,
          highestExpenseMonth: highestExpenseMonth ? { label: highestExpenseMonth.label, expense: highestExpenseMonth.expense } : null,
          highestIncomeMonth: highestIncomeMonth ? { label: highestIncomeMonth.label, income: highestIncomeMonth.income } : null
        },
        months,
        annualCategories,
        deficitAlerts,
        overspentWeeks,
        recommendations
      }
    });
  } catch (err) {
    console.error('Lỗi getAnnualFinanceAnalytics:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tải phân tích tài chính hàng năm.' });
  }
}

module.exports = {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getBudgets,
  setBudget,
  deleteBudget,
  getFinanceAnalytics,
  getAnnualFinanceAnalytics
};
