const StaleIssueAnalyzer = require("./analyzers/staleIssues");
const ContributorAnalyzer = require("./analyzers/contributors");
const PRHealthAnalyzer = require("./analyzers/prHealth");
const ProgressionAnalyzer = require("./analyzers/progression");
const GitHubAPI = require("./api/github");
const config = require("../config/config");

// Welcome banner
function showWelcome() {
    console.log("\n" + "=".repeat(60));
    console.log(" HIERO WORKFLOW AUTOMATION HUB");
    console.log("=".repeat(60));
    console.log("\n Automated workflow analysis for Hiero repositories");
    console.log(" Built for LFX Mentorship 2026\n");
}

// Main menu
function showMenu() {
    console.log("\n" + "=".repeat(60));
    console.log("  📋 MAIN MENU");
    console.log("=".repeat(60));
    console.log("\n  1. Analyze Stale Issues");
    console.log("  2. Validate Contributor");
    console.log("  3. Check PR Health");
    console.log("  4. Analyze Developer Progression");
    console.log("  5. Run Full Repository Analysis");
    console.log("  6. Check API Rate Limit");
    console.log("  7. Exit\n");
}

// Run stale issue analysis
async function runStaleIssueAnalysis() {
    const analyzer = new StaleIssueAnalyzer();

    console.log("\nRunning Stale Issue Analysis...");
    console.log("Analyzing repositories:", config.repos.join(", "));

    for (const repo of config.repos.slice(0, 3)) {
        // Analyze first 3 to save API calls
        const report = await analyzer.analyze(config.github.org, repo);
        console.log(report);
    }
}

// Run contributor validation
async function runContributorValidation() {
    const analyzer = new ContributorAnalyzer();

  // Example: validate a test user
    const username = "octocat";
    const repo = config.repos[0]; // Use first repo

    const report = await analyzer.validateContributor(
        username,
        config.github.org,
        repo,
    );
    console.log(report);

    console.log("\nTIP: To validate a different user, modify the username in src/index.js");
}

// Run PR health analysis
async function runPRHealthAnalysis() {
    const analyzer = new PRHealthAnalyzer();

    console.log("\nRunning PR Health Analysis...");
    console.log("Analyzing repositories:", config.repos.slice(0, 2).join(", "));

    for (const repo of config.repos.slice(0, 2)) {
        // Analyze first 2
        const report = await analyzer.analyze(config.github.org, repo);
        console.log(report);
    }
}

// Run developer progression analysis
async function runProgressionAnalysis() {
    const analyzer = new ProgressionAnalyzer();

    const username = "octocat";
    const repo = config.repos[0];

    const report = await analyzer.analyzeContributor(
        username,
        config.github.org,
        repo,
    );
    console.log(report);

    console.log(
        "\nTIP: To analyze a different user, modify the username in src/index.js",
    );
}

// Run full analysis
async function runFullAnalysis() {
    const repo = config.repos[0]; // Analyze first repo

    console.log(`\nRunning FULL Analysis on ${repo}...`);
    console.log("=".repeat(60));

    // Stale issues
    const staleAnalyzer = new StaleIssueAnalyzer();
    const staleReport = await staleAnalyzer.analyze(config.github.org, repo);
    console.log(staleReport);

    // PR health
    const prAnalyzer = new PRHealthAnalyzer();
    const prReport = await prAnalyzer.analyze(config.github.org, repo);
    console.log(prReport);

    console.log("\nFull analysis complete!");
}

// Check API rate limit
async function checkRateLimit() {
    const api = new GitHubAPI();

    try {
        const rateLimit = await api.checkRateLimit();

        console.log("\nGitHub API Rate Limit Status");
        console.log("=".repeat(60));
        console.log(`   Limit: ${rateLimit.rate.limit} requests/hour`);
        console.log(`   Remaining: ${rateLimit.rate.remaining}`);
        console.log(`   Used: ${rateLimit.rate.limit - rateLimit.rate.remaining}`);

        const resetDate = new Date(rateLimit.rate.reset * 1000);
        console.log(`  Resets at: ${resetDate.toLocaleString()}`);

        if (rateLimit.rate.remaining < 100) {
            console.log("\n  ⚠️  WARNING: Low on API requests!");
        }
        else {
            console.log("\n  ✅ Good to go!");
        }
    }
    catch(error) {
        console.log(`\n❌ Error checking rate limit: ${error.message}`);
    }
}

// Simple demo mode (auto-run without menu)
async function runDemo() {
    showWelcome();

    console.log("\n🎬 RUNNING DEMO MODE...");
    console.log("This will run sample analyses to demonstrate functionality.\n");

    // Check token is configured
    if (
        !config.github.token ||
        config.github.token === "your_github_token_here"
    ) {
        console.log("❌ ERROR: GitHub token not configured!");
        console.log("\nPlease:");
        console.log("1. Copy .env.example to .env");
        console.log("2. Add your GitHub token to .env");
        console.log("3. Get token from: https://github.com/settings/tokens\n");
        return;
    }

    // Run sample analyses
    await checkRateLimit();
    await runStaleIssueAnalysis();
    await runPRHealthAnalysis();

    console.log("\n" + "=".repeat(60));
    console.log(" DEMO COMPLETE!");
    console.log("=".repeat(60));
    console.log("\n  To run specific analyses:");
    console.log(" • Modify src/index.js");
    console.log(" • Call specific analyzer functions");
    console.log(" • Or build an interactive menu\n");
}

// Main function
async function main() {
    // For now, run in demo mode
    // You can extend this to add an interactive menu later
    await runDemo();
}

// Run the application
main().catch((error) => {
    console.error("\nFatal error:", error.message);
    process.exit(1);
});
