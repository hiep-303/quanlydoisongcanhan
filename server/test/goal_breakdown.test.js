const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const {
  evaluateStageMetrics,
  assessH2Feasibility,
  calculateAnnualBreakdown
} = require('../src/controllers/goalController');

describe('Quy tắc kiểm soát mức không đạt chỉ tiêu (30% Max Deficit / 70% Threshold Rule)', () => {
  const target = 12000000; // 12 triệu VND như ví dụ của yêu cầu

  test('Trường hợp 1: Kết quả thực tế >= 100% chỉ tiêu -> Đạt chỉ tiêu (ACHIEVED, xanh lá)', () => {
    // 12M / 12M = 100%
    const res100 = evaluateStageMetrics(target, 12000000);
    assert.strictEqual(res100.status, 'ACHIEVED');
    assert.strictEqual(res100.isRedAlert, false);
    assert.strictEqual(res100.color, 'green');
    assert.strictEqual(res100.completionRate, 100);
    assert.strictEqual(res100.deficit, 0);
    assert.strictEqual(res100.deficitRate, 0);

    // Vượt chỉ tiêu: 15M / 12M = 125%
    const res125 = evaluateStageMetrics(target, 15000000);
    assert.strictEqual(res125.status, 'ACHIEVED');
    assert.strictEqual(res125.isRedAlert, false);
    assert.strictEqual(res125.color, 'green');
    assert.strictEqual(res125.completionRate, 125);
    assert.strictEqual(res125.deficit, 0);
  });

  test('Trường hợp 2: Kết quả thực tế từ 70% đến dưới 100% chỉ tiêu -> Cảnh báo chưa đạt (WARNING, vàng/cam), sai lệch <= 30%', () => {
    // 9M / 12M = 75%, hụt 3M (25% <= 30%)
    const res = evaluateStageMetrics(target, 9000000);
    assert.strictEqual(res.status, 'WARNING');
    assert.strictEqual(res.isRedAlert, false);
    assert.strictEqual(res.color, 'orange');
    assert.strictEqual(res.completionRate, 75);
    assert.strictEqual(res.deficit, 3000000);
    assert.strictEqual(res.deficitRate, 25);
  });

  test('Trường hợp 3: Tại đúng ngưỡng 70% (8.400.000đ) -> Cảnh báo vàng/cam, KHÔNG kích hoạt báo động đỏ', () => {
    // 8.4M / 12M = đúng 70.0%, hụt 3.6M (30.0% <= 30%)
    const res = evaluateStageMetrics(target, 8400000);
    assert.strictEqual(res.status, 'WARNING');
    assert.strictEqual(res.isRedAlert, false, 'Tại đúng ngưỡng 70% KHÔNG được kích hoạt báo động đỏ!');
    assert.strictEqual(res.color, 'orange');
    assert.strictEqual(res.completionRate, 70);
    assert.strictEqual(res.deficit, 3600000);
    assert.strictEqual(res.deficitRate, 30);
  });

  test('Trường hợp 4: Thấp hơn ngưỡng 70% (sai lệch > 30%) -> Kích hoạt BÁO ĐỘNG ĐỎ (RED_ALERT, đỏ)', () => {
    // 7M / 12M = 58.33%, hụt 5M (41.67% > 30%)
    const res = evaluateStageMetrics(target, 7000000);
    assert.strictEqual(res.status, 'RED_ALERT');
    assert.strictEqual(res.isRedAlert, true, 'Thấp hơn 70% phải kích hoạt báo động đỏ!');
    assert.strictEqual(res.color, 'red');
    assert.strictEqual(res.completionRate, 58.33);
    assert.strictEqual(res.deficit, 5000000);
    assert.strictEqual(res.deficitRate, 41.67);

    // Cận biên dưới 70%: 8.390.000đ / 12M = 69.92% (< 70%)
    const resMarginal = evaluateStageMetrics(target, 8390000);
    assert.strictEqual(resMarginal.status, 'RED_ALERT');
    assert.strictEqual(resMarginal.isRedAlert, true);
    assert.strictEqual(resMarginal.color, 'red');
  });

  test('Trường hợp 5: Xử lý dữ liệu biên (Edge cases: target = 0, âm, null, chuỗi số)', () => {
    // target = 0
    const zeroTarget = evaluateStageMetrics(0, 500);
    assert.strictEqual(zeroTarget.target, 0);
    assert.strictEqual(zeroTarget.isRedAlert, false);

    // chuỗi ký tự hợp lệ
    const strRes = evaluateStageMetrics('10000000', '6500000');
    assert.strictEqual(strRes.completionRate, 65);
    assert.strictEqual(strRes.isRedAlert, true);

    // số âm
    const negRes = evaluateStageMetrics(-100, -50);
    assert.strictEqual(negRes.target, 0);
  });
});

describe('Phân cấp mục tiêu 1 năm (Hierarchy: Năm -> H1/H2 -> Quý -> Tháng -> Tuần)', () => {
  test('Tạo cây phân cấp đầy đủ và đúng tỷ lệ chỉ tiêu', () => {
    const annualTarget = 120000000; // 120 triệu VND
    const breakdown = calculateAnnualBreakdown({
      annualTarget,
      unit: 'VNĐ',
      targetType: 'finance',
      categoryName: 'Tài chính & Tiền bạc',
      h1Actual: 36000000, // 36M / 60M = 60% (< 70% -> Red Alert)
      year: 2026
    });

    // Năm & 6 tháng
    assert.strictEqual(breakdown.annual_target, 120000000);
    assert.strictEqual(breakdown.h1.target, 60000000);
    assert.strictEqual(breakdown.h1.actual, 36000000);
    assert.strictEqual(breakdown.h1.is_red_alert, true);
    assert.strictEqual(breakdown.h1.deficit, 24000000);
    assert.strictEqual(breakdown.h1.deficit_rate, 40);

    // Quý: 2 Quý ở H1, 2 Quý ở H2
    assert.strictEqual(breakdown.h1.quarters.length, 2);
    assert.strictEqual(breakdown.h2.quarters.length, 2);
    assert.strictEqual(breakdown.h1.quarters[0].target, 30000000); // Q1 = 30M
    assert.strictEqual(breakdown.h1.quarters[1].target, 30000000); // Q2 = 30M

    // Tháng: Mỗi Quý có 3 tháng
    assert.strictEqual(breakdown.h1.quarters[0].months.length, 3);
    assert.strictEqual(breakdown.h1.quarters[0].months[0].target, 10000000); // M1 = 10M

    // Tuần: Mỗi Tháng có 4 tuần
    assert.strictEqual(breakdown.h1.quarters[0].months[0].weeks.length, 4);
    assert.strictEqual(breakdown.h1.quarters[0].months[0].weeks[0].target, 2500000); // W1 = 2.5M
  });

  test('Tái cân bằng H2 khi Báo động đỏ (Chiến lược dồn bù vs Thực tế)', () => {
    const annualTarget = 100000000;
    // H1 mục tiêu 50M, thực tế 30M -> hụt 20M (60% < 70% -> Red alert)
    const breakdownComp = calculateAnnualBreakdown({
      annualTarget,
      unit: 'VNĐ',
      h1Actual: 30000000,
      strategy: 'compensate'
    });

    // Dồn bù: H2 target = 50M + 20M = 70M
    assert.strictEqual(breakdownComp.h2.adjusted_target, 70000000);
    assert.strictEqual(breakdownComp.h2.is_rebalanced, true);
    assert.strictEqual(breakdownComp.h2.quarters[0].target, 35000000); // Q3 = 35M
    assert.strictEqual(breakdownComp.h2.quarters[1].target, 35000000); // Q4 = 35M

    // Đánh giá tính khả thi
    const feas = assessH2Feasibility(50000000, 70000000);
    assert.strictEqual(feas.level, 'challenging');
    assert.strictEqual(feas.rate, 40);
  });
});
