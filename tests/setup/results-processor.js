/**
 * Test Results Processor
 * Processes and formats test results for comprehensive reporting
 */

import fs from 'fs/promises';
import path from 'path';

class TestResultsProcessor {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        todo: 0
      },
      testTypes: {
        unit: { passed: 0, failed: 0, skipped: 0 },
        integration: { passed: 0, failed: 0, skipped: 0 },
        e2e: { passed: 0, failed: 0, skipped: 0 },
        browser: { passed: 0, failed: 0, skipped: 0 },
        visual: { passed: 0, failed: 0, skipped: 0 },
        accessibility: { passed: 0, failed: 0, skipped: 0 },
        performance: { passed: 0, failed: 0, skipped: 0 },
        security: { passed: 0, failed: 0, skipped: 0 },
        contract: { passed: 0, failed: 0, skipped: 0 },
        smoke: { passed: 0, failed: 0, skipped: 0 },
        load: { passed: 0, failed: 0, skipped: 0 }
      },
      coverage: {
        global: {
          lines: { total: 0, covered: 0, percentage: 0 },
          functions: { total: 0, covered: 0, percentage: 0 },
          branches: { total: 0, covered: 0, percentage: 0 },
          statements: { total: 0, covered: 0, percentage: 0 }
        },
        byFile: {}
      },
      performance: {
        totalDuration: 0,
        averageTestDuration: 0,
        slowestTests: [],
        fastestTests: []
      },
      failures: [],
      warnings: []
    };
  }

  /**
   * Process Jest test results
   */
  processResults(testResults) {
    console.log('📊 Processing test results...');
    
    // Process overall summary
    this.processSummary(testResults);
    
    // Process test types
    this.processTestTypes(testResults);
    
    // Process coverage data
    this.processCoverage(testResults);
    
    // Process performance metrics
    this.processPerformance(testResults);
    
    // Process failures and warnings
    this.processFailures(testResults);
    
    // Generate reports
    this.generateReports();
    
    // Validate coverage requirements
    this.validateCoverageRequirements();
    
    return this.results;
  }

  processSummary(testResults) {
    this.results.summary = {
      total: testResults.numTotalTests,
      passed: testResults.numPassedTests,
      failed: testResults.numFailedTests,
      skipped: testResults.numPendingTests,
      todo: testResults.numTodoTests || 0
    };
  }

  processTestTypes(testResults) {
    testResults.testResults.forEach(testFile => {
      const filePath = testFile.testFilePath;
      const testType = this.identifyTestType(filePath);
      
      if (!this.results.testTypes[testType]) {
        this.results.testTypes[testType] = { passed: 0, failed: 0, skipped: 0 };
      }
      
      testFile.testResults.forEach(test => {
        switch (test.status) {
          case 'passed':
            this.results.testTypes[testType].passed++;
            break;
          case 'failed':
            this.results.testTypes[testType].failed++;
            break;
          case 'skipped':
          case 'pending':
            this.results.testTypes[testType].skipped++;
            break;
        }
      });
    });
  }

  identifyTestType(filePath) {
    const fileName = path.basename(filePath);
    
    if (fileName.includes('.unit.test.')) return 'unit';
    if (fileName.includes('.integration.test.')) return 'integration';
    if (fileName.includes('.e2e.test.')) return 'e2e';
    if (fileName.includes('.browser.test.')) return 'browser';
    if (fileName.includes('.visual.test.')) return 'visual';
    if (fileName.includes('.a11y.test.')) return 'accessibility';
    if (fileName.includes('.performance.test.')) return 'performance';
    if (fileName.includes('.security.test.')) return 'security';
    if (fileName.includes('.contract.test.')) return 'contract';
    if (fileName.includes('.smoke.test.')) return 'smoke';
    if (fileName.includes('.load.test.')) return 'load';
    
    // Default to unit tests
    return 'unit';
  }

  processCoverage(testResults) {
    if (!testResults.coverageMap) return;
    
    const coverageData = testResults.coverageMap.data;
    let totalLines = 0, coveredLines = 0;
    let totalFunctions = 0, coveredFunctions = 0;
    let totalBranches = 0, coveredBranches = 0;
    let totalStatements = 0, coveredStatements = 0;
    
    Object.keys(coverageData).forEach(filePath => {
      const fileCoverage = coverageData[filePath];
      
      // Lines
      const lines = fileCoverage.l || {};
      const fileLines = Object.keys(lines).length;
      const fileCoveredLines = Object.values(lines).filter(count => count > 0).length;
      
      // Functions  
      const functions = fileCoverage.f || {};
      const fileFunctions = Object.keys(functions).length;
      const fileCoveredFunctions = Object.values(functions).filter(count => count > 0).length;
      
      // Branches
      const branches = fileCoverage.b || {};
      const fileBranches = Object.keys(branches).length;
      const fileCoveredBranches = Object.values(branches)
        .filter(branch => Array.isArray(branch) && branch.some(count => count > 0)).length;
      
      // Statements
      const statements = fileCoverage.s || {};
      const fileStatements = Object.keys(statements).length;
      const fileCoveredStatements = Object.values(statements).filter(count => count > 0).length;
      
      // Accumulate totals
      totalLines += fileLines;
      coveredLines += fileCoveredLines;
      totalFunctions += fileFunctions;
      coveredFunctions += fileCoveredFunctions;
      totalBranches += fileBranches;
      coveredBranches += fileCoveredBranches;
      totalStatements += fileStatements;
      coveredStatements += fileCoveredStatements;
      
      // Store per-file coverage
      this.results.coverage.byFile[filePath] = {
        lines: { total: fileLines, covered: fileCoveredLines, percentage: this.calculatePercentage(fileCoveredLines, fileLines) },
        functions: { total: fileFunctions, covered: fileCoveredFunctions, percentage: this.calculatePercentage(fileCoveredFunctions, fileFunctions) },
        branches: { total: fileBranches, covered: fileCoveredBranches, percentage: this.calculatePercentage(fileCoveredBranches, fileBranches) },
        statements: { total: fileStatements, covered: fileCoveredStatements, percentage: this.calculatePercentage(fileCoveredStatements, fileStatements) }
      };
    });
    
    // Calculate global coverage
    this.results.coverage.global = {
      lines: { total: totalLines, covered: coveredLines, percentage: this.calculatePercentage(coveredLines, totalLines) },
      functions: { total: totalFunctions, covered: coveredFunctions, percentage: this.calculatePercentage(coveredFunctions, totalFunctions) },
      branches: { total: totalBranches, covered: coveredBranches, percentage: this.calculatePercentage(coveredBranches, totalBranches) },
      statements: { total: totalStatements, covered: coveredStatements, percentage: this.calculatePercentage(coveredStatements, totalStatements) }
    };
  }

  calculatePercentage(covered, total) {
    return total === 0 ? 100 : Math.round((covered / total) * 100 * 100) / 100;
  }

  processPerformance(testResults) {
    const durations = testResults.testResults
      .flatMap(testFile => testFile.testResults)
      .map(test => ({
        name: test.fullName,
        duration: test.duration || 0
      }))
      .filter(test => test.duration > 0);
    
    this.results.performance.totalDuration = durations.reduce((sum, test) => sum + test.duration, 0);
    this.results.performance.averageTestDuration = durations.length > 0 
      ? Math.round(this.results.performance.totalDuration / durations.length)
      : 0;
    
    // Sort by duration
    durations.sort((a, b) => b.duration - a.duration);
    
    this.results.performance.slowestTests = durations.slice(0, 10);
    this.results.performance.fastestTests = durations.slice(-10).reverse();
  }

  processFailures(testResults) {
    testResults.testResults.forEach(testFile => {
      testFile.testResults
        .filter(test => test.status === 'failed')
        .forEach(test => {
          this.results.failures.push({
            testName: test.fullName,
            filePath: testFile.testFilePath,
            error: test.failureMessages.join('\n'),
            duration: test.duration
          });
        });
    });
  }

  async generateReports() {
    try {
      const reportsDir = path.join(process.cwd(), 'coverage');
      
      // Ensure reports directory exists
      await fs.mkdir(reportsDir, { recursive: true });
      
      // Generate JSON report
      await fs.writeFile(
        path.join(reportsDir, 'test-results.json'),
        JSON.stringify(this.results, null, 2)
      );
      
      // Generate HTML summary report
      const htmlReport = this.generateHTMLReport();
      await fs.writeFile(
        path.join(reportsDir, 'test-summary.html'),
        htmlReport
      );
      
      // Generate coverage badge data
      const badgeData = this.generateBadgeData();
      await fs.writeFile(
        path.join(reportsDir, 'coverage-badges.json'),
        JSON.stringify(badgeData, null, 2)
      );
      
      console.log('📊 Test reports generated in coverage/ directory');
      
    } catch (error) {
      console.error('❌ Failed to generate reports:', error.message);
      this.results.warnings.push(`Report generation failed: ${error.message}`);
    }
  }

  generateHTMLReport() {
    const { summary, testTypes, coverage, performance } = this.results;
    const passRate = summary.total > 0 ? Math.round((summary.passed / summary.total) * 100) : 0;
    const overallCoverage = Math.round(
      (coverage.global.lines.percentage + 
       coverage.global.functions.percentage + 
       coverage.global.branches.percentage + 
       coverage.global.statements.percentage) / 4
    );
    
    return `
<!DOCTYPE html>
<html>
<head>
    <title>USD/JPY Tracker - Test Results</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .summary { background: #f5f5f5; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
        .metric { display: inline-block; margin: 10px 20px; text-align: center; }
        .metric-value { font-size: 2em; font-weight: bold; }
        .metric-label { font-size: 0.9em; color: #666; }
        .test-types { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 30px 0; }
        .test-type { background: white; border: 1px solid #ddd; padding: 15px; border-radius: 8px; }
        .coverage-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .coverage-table th, .coverage-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        .coverage-table th { background-color: #f2f2f2; }
        .pass { color: #28a745; }
        .fail { color: #dc3545; }
        .skip { color: #ffc107; }
        .coverage-100 { background-color: #d4edda; }
        .coverage-good { background-color: #fff3cd; }
        .coverage-poor { background-color: #f8d7da; }
    </style>
</head>
<body>
    <h1>USD/JPY Tracker - Test Results</h1>
    <div class="summary">
        <div class="metric">
            <div class="metric-value ${passRate === 100 ? 'pass' : passRate >= 80 ? 'skip' : 'fail'}">${passRate}%</div>
            <div class="metric-label">Pass Rate</div>
        </div>
        <div class="metric">
            <div class="metric-value ${overallCoverage === 100 ? 'pass' : overallCoverage >= 80 ? 'skip' : 'fail'}">${overallCoverage}%</div>
            <div class="metric-label">Coverage</div>
        </div>
        <div class="metric">
            <div class="metric-value">${summary.total}</div>
            <div class="metric-label">Total Tests</div>
        </div>
        <div class="metric">
            <div class="metric-value">${Math.round(performance.totalDuration / 1000)}s</div>
            <div class="metric-label">Duration</div>
        </div>
    </div>
    
    <h2>Test Results by Type</h2>
    <div class="test-types">
        ${Object.entries(testTypes).map(([type, results]) => `
            <div class="test-type">
                <h3>${type.charAt(0).toUpperCase() + type.slice(1)}</h3>
                <div class="pass">✓ ${results.passed} passed</div>
                <div class="fail">✗ ${results.failed} failed</div>
                <div class="skip">○ ${results.skipped} skipped</div>
            </div>
        `).join('')}
    </div>
    
    <h2>Coverage Report</h2>
    <table class="coverage-table">
        <thead>
            <tr>
                <th>Metric</th>
                <th>Covered</th>
                <th>Total</th>
                <th>Percentage</th>
            </tr>
        </thead>
        <tbody>
            ${['lines', 'functions', 'branches', 'statements'].map(metric => `
                <tr class="${coverage.global[metric].percentage === 100 ? 'coverage-100' : coverage.global[metric].percentage >= 80 ? 'coverage-good' : 'coverage-poor'}">
                    <td>${metric.charAt(0).toUpperCase() + metric.slice(1)}</td>
                    <td>${coverage.global[metric].covered}</td>
                    <td>${coverage.global[metric].total}</td>
                    <td>${coverage.global[metric].percentage}%</td>
                </tr>
            `).join('')}
        </tbody>
    </table>
    
    ${this.results.failures.length > 0 ? `
        <h2>Test Failures</h2>
        <div>
            ${this.results.failures.map(failure => `
                <div style="background: #f8d7da; padding: 15px; margin: 10px 0; border-radius: 5px;">
                    <h4>${failure.testName}</h4>
                    <p><strong>File:</strong> ${failure.filePath}</p>
                    <pre style="background: white; padding: 10px; border-radius: 3px; overflow-x: auto;">${failure.error}</pre>
                </div>
            `).join('')}
        </div>
    ` : ''}
    
    <p><em>Generated on ${this.results.timestamp}</em></p>
</body>
</html>`;
  }

  generateBadgeData() {
    const { summary, coverage } = this.results;
    const passRate = summary.total > 0 ? Math.round((summary.passed / summary.total) * 100) : 0;
    
    return {
      tests: {
        schemaVersion: 1,
        label: 'tests',
        message: `${summary.passed}/${summary.total} passing`,
        color: passRate === 100 ? 'brightgreen' : passRate >= 80 ? 'yellow' : 'red'
      },
      coverage: {
        schemaVersion: 1,
        label: 'coverage',
        message: `${coverage.global.lines.percentage}%`,
        color: coverage.global.lines.percentage === 100 ? 'brightgreen' : 
               coverage.global.lines.percentage >= 80 ? 'yellow' : 'red'
      }
    };
  }

  validateCoverageRequirements() {
    const { coverage } = this.results;
    const requiredCoverage = 100;
    
    const failedMetrics = [];
    
    ['lines', 'functions', 'branches', 'statements'].forEach(metric => {
      if (coverage.global[metric].percentage < requiredCoverage) {
        failedMetrics.push({
          metric,
          actual: coverage.global[metric].percentage,
          required: requiredCoverage
        });
      }
    });
    
    if (failedMetrics.length > 0) {
      console.error('❌ COVERAGE REQUIREMENTS NOT MET:');
      failedMetrics.forEach(({ metric, actual, required }) => {
        console.error(`   ${metric}: ${actual}% (required: ${required}%)`);
      });
      
      this.results.warnings.push('Coverage requirements not met');
      
      // Fail the test run if coverage is below requirements
      if (process.env.ENFORCE_COVERAGE !== 'false') {
        process.exit(1);
      }
    } else {
      console.log('✅ All coverage requirements met (100%)');
    }
  }
}

// Export function for Jest
export default function(testResults) {
  const processor = new TestResultsProcessor();
  return processor.processResults(testResults);
}

export { TestResultsProcessor };