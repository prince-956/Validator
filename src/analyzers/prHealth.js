const GitHubAPI = require('../api/github')
const {daySince} = require('../utils/dates')
const {formatHeader, formatSubheader, formatStats} = require('../utils/formatters')
const config = require('../../config/config')

class PRHealthAnalyzer {
    constructor() {
        this.api = new GitHubAPI()
        this.oldPRThreshold = config.thresholds.oldPRDays
    }

    /**
     * analyze PR health in a repo
     * @param {string} owner
     * @param {string} repo
     * @returns {Promise<string>} - analysis report
     */
    async analyze(owner, repo) {
        try {
            console.log(`\nFetching pull requests from ${owner}/${repo}...`)

            const prs = await this.api.getPRs(owner, repo)

            if (prs.length === 0) {
                return `\nNo open pull requests in ${repo}!`
            }

            const analyzed = this.analyzePRs(prs)
            const categorized = this.categorizePRs(analyzed)
            const metrics = this.calculateMetrics(analyzed)

            return this.generateReport(repo, categorized, metrics)
        }
        catch(error) {
            return  `\nError analyzing PRs in ${repo} : ${error.message}`
        }
    }

    /**
     * analyze individual PRs
     * @param {Array} prs - array of PRs
     * @returns {Array} - analyzed PRs with age data
     */
    analyzePRs(prs) {
        return prs.map(pr => ({
            number : pr.number,
            title : pr.title,
            author : pr.user.login,
            createdAt : pr.created_at,
            age : daySince(pr.created_at),
            draft : pr.draft,
            reviewComments : pr.review_comments,
            comments : pr.comments
        }))
    }

    /**
     * categorize PRs by status
     * @param {Array} prs - analyzed prs
     * @return {object} - categorized PRs
     */
    categorizePRs(prs) {
        return {
            critical : prs.filter(pr => pr.age > this.oldPRThreshold && !pr.draft),
            draft : prs.filter(pr => pr.draft),
            recent : prs.filter(pr => pr.age <= 7 && !pr.draft),
            active : prs.filter(pr => pr.age <= this.oldPRThreshold && pr.age>7 && !pr.draft)
        }
    }

    /**
     * calculate PR metrics
     * @param {Array} prs - analyzed PRs
     * @returns {object} - metrics
     */
    calculateMetrics(prs) {
        if (prs.length === 0) {
            return {
                avgAge : 0,
                oldest : null,
                totalReviews : 0
            }
        }

        const avgAge = Math.round(prs.reduce((sum, pr) => sum + pr.age, 0) / prs.length)
        const oldest = prs.reduce((old, pr) => pr.age > old.age ? pr : old, prs[0]) // PR object & null if empty array
        const totalReviews = prs.reduce((sum, pr) => sum + pr.reviewComments, 0)

        return {avgAge, oldest, totalReviews}
    }

    /**
     * generate PR health report
     * @param {string} repo
     * @param {object} categorized
     * @param {object} metrics
     * @returns {string} - fomatted report
     */
    generateReport(repo, categorized, metrics) {
        const totalPRs = Object.values(categorized).reduce((sum, arr) => sum + arr.length, 0)

        let report = formatHeader(`PR HEALTH ANALYSIS : ${repo}`)

        report += formatStats({
            'Total Open PRs' : totalPRs,
            'Average Age' : `${metrix.avgAge} days`,
            'Total Review Comments' : metrix.totalReviews
        })

        if (metrics.oldest) {
            report += `\nOldest PR : #${metrics.oldest.number} (${metrics.oldest.age} days old)`
        }

        // critical PRs (old, no reviews)
        if (categorized.critical.length > 0) {
            report += formatSubheader(`\nCRITICAL (${this.oldPRThreshold} days old)`)

            categorized.critical.slice(0, 5).forEach(pr => {
                report += `\n #${pr.number} : ${pr.title}`
                report += `\n   Author : ${pr.author} | ${pr.age} days old`

                if (pr.reviewComments > 0) {
                    report += ` | ${pr.reviewComments} review comments`
                }
            })

            if (categorized.critical.length > 5) {
                report += `\n ... and ${categorized.critical.length-5} more`
            }
        }

        // active PRs (recent activity)
        if (categorized.active.length > 0) {
            report += formatSubheader(`\nACTIVE (7-14 days old)`)

            categorized.active.slice(0, 5).forEach(pr => {
                report += `\n #${pr.number} : ${pr.title}`
                report += `\n   Author : ${pr.author} | ${pr.age} days old`
            })

            if (categorized.active.length > 5) {
                report += `\n ... and ${categorized.active.length-5} more`
            }
        }

        // draft PRs
        if (categorized.draft.length > 0) {
            report += formatSubheader(`\nDRAFT PRs`)
            report += `\n ${categorized.draft.length} draft PR(s) in progress`
        }

        // recent PRs
        if (categorized.recent.length > 0) {
            report += formatSubheader(`\nRECENT (<7 days old)`)
            report += `\n ${categorized.recent.length} recently opened PR(s)`
        }

        return report + '\n'
    }
}

module.exports = PRHealthAnalyzer