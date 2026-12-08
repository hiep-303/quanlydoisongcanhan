require('dotenv').config();
const { test, describe, after } = require('node:test');
const assert = require('node:assert/strict');
const { getAnnualFinanceAnalytics } = require('../src/controllers/financeController');
const { queryOne, pool } = require('../src/config/db');

describe('Thống kê tài chính hàng năm, hàng tháng và hàng tuần (Annual, Monthly & Weekly Finance Analytics)', () => {
  after(async () => {
    await pool.end();
  });

  test('Phân tích trả về đủ cấu trúc: Cả năm, 12 tháng và chia tuần tự động theo lịch thực tế', async () => {
    // Lấy 1 user bất kỳ trong hệ thống (PostgreSQL)
    const user = await queryOne('SELECT id FROM users LIMIT 1');
    const userId = user ? user.id : 'usr_test_default';
    let responseData = null;
    let statusCode = 200;

    const req = {
      user: { id: userId },
      query: { year: '2026' }
    };

    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        responseData = payload;
        return this;
      }
    };

    await getAnnualFinanceAnalytics(req, res);

    assert.strictEqual(responseData.success, true);
    assert.strictEqual(responseData.data.year, 2026);

    // Kiểm tra cấu trúc tổng kết năm
    const { summary, months } = responseData.data;
    assert.ok(summary, 'Phải có trường summary');
    assert.strictEqual(typeof summary.totalIncome, 'number');
    assert.strictEqual(typeof summary.totalExpense, 'number');
    assert.strictEqual(typeof summary.netSavings, 'number');
    assert.ok(['surplus', 'deficit'].includes(summary.status));

    // Kiểm tra cấu trúc 12 tháng
    assert.strictEqual(months.length, 12, 'Phải chia nhỏ đủ 12 tháng trong năm');

    for (let i = 0; i < 12; i++) {
      const m = months[i];
      assert.strictEqual(m.month, i + 1);
      assert.strictEqual(m.label, `Tháng ${i + 1}`);
      assert.strictEqual(typeof m.income, 'number');
      assert.strictEqual(typeof m.expense, 'number');
      assert.strictEqual(typeof m.net, 'number');
      assert.ok(['surplus', 'deficit'].includes(m.status), 'Mỗi tháng phải có trạng thái Dư (surplus) hoặc Thiếu (deficit)');
      assert.ok(m.daysInMonth >= 28 && m.daysInMonth <= 31, 'Số ngày trong tháng phải từ 28 đến 31');

      // Kiểm tra cấu trúc chia tuần tự động theo lịch thực tế
      assert.ok(m.weeks.length >= 4 && m.weeks.length <= 6, `Tháng ${m.month} phải có từ 4 đến 6 tuần theo lịch thực tế (hiện có ${m.weeks.length} tuần)`);

      const totalWeekDays = m.weeks.reduce((sum, w) => sum + w.daysCount, 0);
      assert.strictEqual(totalWeekDays, m.daysInMonth, `Tổng số ngày các tuần trong Tháng ${m.month} (${totalWeekDays}) phải bằng số ngày thực tế của tháng (${m.daysInMonth})`);

      m.weeks.forEach(w => {
        assert.ok(w.weekNumber >= 1 && w.weekNumber <= 6);
        assert.strictEqual(typeof w.expense, 'number');
        assert.strictEqual(typeof w.benchmark, 'number');
        assert.strictEqual(typeof w.dailyBudget, 'number');
        assert.ok(Array.isArray(w.topCategories), 'Tuần phải có danh sách hạng mục chi tiêu');
        assert.ok(Array.isArray(w.dailyBreakdown), 'Tuần phải có danh sách phân tích theo từng ngày');
        assert.strictEqual(w.dailyBreakdown.length, w.daysCount, 'Số ngày trong dailyBreakdown phải khớp với daysCount của tuần');

        w.dailyBreakdown.forEach(day => {
          assert.strictEqual(typeof day.dayNum, 'number');
          assert.strictEqual(typeof day.expense, 'number');
          assert.ok(Array.isArray(day.transactions), 'Mỗi ngày phải có danh sách giao dịch kèm thời điểm');
        });
      });
    }
  });
});
