// stale issues => issues that are open for a long time without activity


const GitHubAPI = require('../api/github')
const {daySince, formatDate} = require('../utils/dates')
const {formatHeader, formatSubheader, formatStats} = require('../utils/formatters')
const config = require('../../config/config')


class StaleIssueAnalyzer {
    constructor() {
        this.api = new GitHubAPI()
        this.threshold = config.thresholds.staleDays
    }

    /**
     * analyze stale issues in a repository
     * @param {string} owner
     * @param {string} repo
     * @returns {Promise<string>} analysis report
     */
    async analyze(owner, repo) {
        try {
            console.log(`Fetching issues from ${owner}/${repo}...`)

            const issues = await this.api.getIssues(owner, repo)

            if (issues.length === 0) {
                return `No open issues found in ${repo}!`
            }

            const staleIssues = this.findStaleIssues(issues)
            const categorized = this.categorizeByAge(staleIssues)

            return this.generateReport(repo, issues.length, categorized)
        }
        catch(error) {
            return `\nError analyzing ${repo} : ${error.message}`
        }
    }

    /**
     * find stale issues based on threshold
     * @param {Array} issues - array of issues
     * @returns {Array} - stale issues with age date
     */
    findStaleIssues(issues) {
        return issues.map(issue => ({
            number : issue.number,
            title : issue.title,
            updatedAt : issue.updated_at,
            age : daySince(issue.updated_at),
            labels : issue.labels.map(l => l.name),
            comments : issue.comments
        }))
        .filter(issue => issue.age > this.threshold)
        .sort((a, b) => b.age-a.age) // descending --> oldest 1st
    }

    /**
     * categorize stale issues by age
     * @param {Array} staleIssues
     * @returns {object} 
     */
    categorizeByAge(staleIssues) {
        return {
            critical : staleIssues.filter(i => i.age>90),    // 90+ days
            attention : staleIssues.filter(i => i.age>60 && i.age<=90),  // 60-90 days
            watch : staleIssues.filter(i => i.age>30 && i.age<=60)   // 30-60 days
        }
    }

    /**
     * generate formatted analysis report
     * @param {string} repo
     * @param {number} totalIssues - total open issues
     * @param {object} categorized - categorized staleIssues
     * @returns {string} report (formatted)
     */
    generateReport(repo, totalIssues, categorized) {
        const staleCount = categorized.critical.length + categorized.attention.length + categorized.watch.length

        let report = formatStats({
            'Total Open Issues' : totalIssues,
            'Stale Issues (>30 days)': staleCount
        })

        // Critical issues list (90+ days)
        if (categorized.critical.length > 0) {
            report += formatSubheader('CRITICAL (90+ days old)')

            categorized.critical.slice(0, 5).forEach(issue => {
                report += `\n #${issue.number} : ${issue.title}`
                report += `\n   Last updated : ${issue.age} days ago`

                if(issue.comments > 0) {
                    report += ` | ${issue.comments} comments`
                }
            })

            if (categorized.critical.length > 5) {
                report += `\n ... and ${categorized.critical.length - 5} more`
            }
        }

        // Attention needed list (60-90 days)
        if (categorized.attention.length > 0) {
            report += formatSubheader('ATTENTIAL NEEDED (60-90 days)')

            categorized.attention.slice(0, 5).forEach(issue => {
                report += `\n #${issue.number} : ${issue.title}`
                report += `\n   Last updated : ${issue.age} days ago`
            })

            if (categorized.attention.length > 5) {
                report += `\n ... and ${categorized.attention.length - 5} more`
            }
        }

        // Watch list (30-60 days)
        if (categorized.watch.length > 0) {
            report += formatSubheader('WATCH (30-60 days)')

            categorized.watch.slice(0, 5).forEach(issue => {
                report += `\n #${issue.number} : ${issue.title}`
                report += `\n   Last updated : ${issue.age} days ago`
            })

            if (categorized.watch.length > 5) {
                report += `\n ... and ${categorized.watch.length - 5} more`
            }
        }


        if (staleCount === 0) {
            report += '\n\nGreat! No stale issues found!'
        }

        return report + '\n'
    }
}

module.exports = StaleIssueAnalyzer
