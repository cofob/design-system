import Testing

@testable import CofobDesign

struct NumberRulesTests {
  @Test(arguments: [
    (CfNumberRules(), 2.0, 1.0, 3.0), (CfNumberRules(step: 0.1), 0.2, 1, 0.3),
    (CfNumberRules(step: 0.1), 0.3, -1, 0.2), (CfNumberRules(min: 0, max: 1, step: 0.3), 0.9, 1, 0.9),
    (CfNumberRules(min: 5, step: 5), 7, 1, 10), (CfNumberRules(min: 5, step: 5), 7, -1, 5),
    (CfNumberRules(step: 15, base: 45), 45, 10, 195), (CfNumberRules(step: nil), 2.35, 1, 3.35),
    (CfNumberRules(step: 0.1, isFree: true), 1.25, 0.1, 1.26), (CfNumberRules(max: 5), 8, 1, 8),
    (CfNumberRules(max: 5), 8, -1, 5), (CfNumberRules(step: 15), -7, 1, 0),
    (CfNumberRules(step: 15), -7, -1, -15),
  ])
  func moves(_ rules: CfNumberRules, _ value: Double, _ steps: Double, _ expected: Double) {
    #expect(rules.move(value, by: steps) == expected)
  }

  @Test func startsAnEmptyFieldAtTheMinimum() {
    #expect(CfNumberRules(min: 5, step: 5).move(nil, by: 1) == 5)
    #expect(CfNumberRules().move(nil, by: 1) == 1)
  }

  @Test func settles() {
    #expect(CfNumberRules(min: 0, max: 10, step: 3).settle(11) == 9)
    #expect(CfNumberRules(min: 0, max: 10, step: 3, isFree: true).settle(11) == 10)
    #expect(CfNumberRules(min: 1).settle(-4) == 1)
    #expect(CfNumberRules(maximumFractionDigits: 2).settle(137.142857) == 137.14)
  }

  @Test func findsTheNearestStep() {
    #expect(CfNumberRules(min: 10, max: 100, step: 10).nearest(84.9) == 80)
    #expect(CfNumberRules(min: 10, max: 100, step: 10).nearest(99) == 100)
    #expect(CfNumberRules(min: -1, max: 1, step: 0.1).nearest(-0.32) == -0.3)
  }

  @Test(arguments: [
    ("960/7", 137.142857142857), ("0.1 + 0.2", 0.3), ("(2 + 3) * 4", 20), ("1,5 × 2", 3), ("−2 - -3", 1),
    ("2e3", 2000), (".5", 0.5),
  ])
  func calculates(_ text: String, _ expected: Double) { #expect(CfNumberRules.calculate(text) == expected) }

  @Test(arguments: ["", "2 +", "(2", "a", "1 / 0", "2 3"]) func ignoresOtherText(_ text: String) {
    #expect(CfNumberRules.calculate(text) == nil)
  }

  @Test func readsANumber() {
    #expect(CfNumberRules.number(" 1,5 ") == 1.5)
    #expect(CfNumberRules.number("−3") == -3)
    #expect(CfNumberRules.number("1+1") == nil)
  }
}
