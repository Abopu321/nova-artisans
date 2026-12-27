// NOVA OS — Phase 4 Automation
// Payroll Engine (CRAFT)
//
// Pure JS, no dependencies. Works in browser (window.NovaPayroll)
// and Node (module.exports).
//
// Policy (agency charter):
//   Budget tiers: small fix 100 · medium feature 300 ·
//                 large module 700 · project milestone 1500 tokens
//   Deductions (builder): bug found in review -20% ·
//                         rework (same bug again) -40% ·
//                         security issue -50%
//   Bonuses: reviewer catches a bug +30 · successful deploy +100
//   CTO fee: 10% of the task budget
//
// Deductions stack multiplicatively, strongest first, and the
// builder payout never goes below 0.
//
// ---- Test cases ----------------------------------------------------
// 1) Clean medium feature, no issues:
//    calculatePayroll({ size:'medium', builder:'PIXEL' })
//    -> budget 300, builder 300, cto 30, total 330
//
// 2) Large module with a bug caught by SENTINEL, deployed by DEPLOY:
//    calculatePayroll({ size:'large', builder:'FORGE',
//                       bugs:1, reviewer:'SENTINEL', deployed:true, deployer:'DEPLOY' })
//    -> budget 700, builder 560 (700 x 0.8), reviewer 30,
//       deployer 100, cto 70, total 760
//
// 3) Milestone with rework + security issue:
//    calculatePayroll({ size:'milestone', builder:'BACKEND',
//                       rework:true, security:true, reviewer:'AUDITOR' })
//    -> budget 1500, builder 450 (1500 x 0.6 x 0.5),
//       reviewer 0 (bug count 0), cto 150, total 600
//
// 4) Small fix, clean, custom budget override:
//    calculatePayroll({ budget:120, builder:'CRAFT' })
//    -> budget 120, builder 120, cto 12, total 132
//
// 5) Two bugs caught (reviewer bonus per bug), no deploy:
//    calculatePayroll({ size:'medium', builder:'NOVA',
//                       bugs:2, reviewer:'SENTINEL' })
//    -> budget 300, builder 192 (300 x 0.8 x 0.8),
//       reviewer 60, cto 30, total 282
// --------------------------------------------------------------------

(function (global) {
  'use strict';

  var BUDGET_TIERS = {
    small: 100,      // chhoto fix
    medium: 300,     // medium feature
    large: 700,      // boro module
    milestone: 1500  // puro project milestone
  };

  var DEDUCTIONS = {
    bug: 0.20,       // review-te bug pele -20% (proti bug-e)
    rework: 0.40,    // ek-i bug abar fire ashle -40%
    security: 0.50   // security problem thakle -50%
  };

  var BONUSES = {
    reviewerPerBug: 30,  // reviewer bug dhorle +30
    deploy: 100          // successful live deploy +100
  };

  var CTO_RATE = 0.10;   // coordinator fee: budget-er 10%

  function round(n) { return Math.round(n); }

  /**
   * calculatePayroll(task)
   * @param {Object} task
   * @param {string} [task.size]      'small'|'medium'|'large'|'milestone'
   * @param {number} [task.budget]    explicit budget (overrides size)
   * @param {string} task.builder     builder agent name
   * @param {number} [task.bugs]      bugs found in review (default 0)
   * @param {boolean} [task.rework]   same bug returned
   * @param {boolean} [task.security] security issue found
   * @param {string} [task.reviewer]  reviewer agent name (bonus if bugs > 0)
   * @param {boolean} [task.deployed] successful live deploy
   * @param {string} [task.deployer]  deploy agent name (default 'DEPLOY')
   * @param {string} [task.cto]       coordinator name (default 'AVYA')
   * @param {string} [task.title]     task title for the ledger
   * @returns {{budget:number, entries:Array, total:number, summary:Object}}
   *   entries: ledger rows {agent, role, tokens, reason}
   */
  function calculatePayroll(task) {
    task = task || {};
    var budget = typeof task.budget === 'number'
      ? task.budget
      : (BUDGET_TIERS[task.size] || BUDGET_TIERS.medium);
    var bugs = Math.max(0, task.bugs | 0);
    var entries = [];

    // --- Builder payout with stacked deductions ---
    var factor = 1;
    var reasons = [];
    for (var i = 0; i < bugs; i++) {
      factor *= (1 - DEDUCTIONS.bug);
      reasons.push('bug -20%');
    }
    if (task.rework) {
      factor *= (1 - DEDUCTIONS.rework);
      reasons.push('rework -40%');
    }
    if (task.security) {
      factor *= (1 - DEDUCTIONS.security);
      reasons.push('security -50%');
    }
    var builderPay = Math.max(0, round(budget * factor));
    entries.push({
      agent: task.builder || 'UNKNOWN',
      role: 'builder',
      tokens: builderPay,
      reason: (task.title || 'Task') + ' — budget ' + budget +
        (reasons.length ? ', deduction: ' + reasons.join(', ') : ', clean pass')
    });

    // --- Reviewer bonus: +30 per bug caught ---
    var reviewerPay = 0;
    if (task.reviewer && bugs > 0) {
      reviewerPay = bugs * BONUSES.reviewerPerBug;
      entries.push({
        agent: task.reviewer,
        role: 'reviewer',
        tokens: reviewerPay,
        reason: bugs + ' bug dhoreche (+30 kore)'
      });
    }

    // --- Deploy bonus: +100 on successful live deploy ---
    var deployPay = 0;
    if (task.deployed) {
      deployPay = BONUSES.deploy;
      entries.push({
        agent: task.deployer || 'DEPLOY',
        role: 'deploy',
        tokens: deployPay,
        reason: 'Successful live deploy'
      });
    }

    // --- CTO fee: 10% of budget ---
    var ctoPay = round(budget * CTO_RATE);
    entries.push({
      agent: task.cto || 'AVYA',
      role: 'cto',
      tokens: ctoPay,
      reason: 'Coordinator fee (budget-er 10%)'
    });

    var total = entries.reduce(function (sum, e) { return sum + e.tokens; }, 0);

    return {
      budget: budget,
      entries: entries,
      total: total,
      summary: {
        builder: builderPay,
        reviewer: reviewerPay,
        deployer: deployPay,
        cto: ctoPay,
        deductionFactor: Math.round(factor * 1000) / 1000
      }
    };
  }

  var api = {
    calculatePayroll: calculatePayroll,
    BUDGET_TIERS: BUDGET_TIERS,
    DEDUCTIONS: DEDUCTIONS,
    BONUSES: BONUSES,
    CTO_RATE: CTO_RATE
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.NovaPayroll = api;
})(typeof window !== 'undefined' ? window : globalThis);
