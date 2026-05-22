const GitHubAPI = require('../api/github')
const {daySince} = require('../utils/dates')
const {formatHeader, formatStats} = require('../utils/formatters')
const config = require('../../config/config')

class ContributorAnalyzer {
    constructor() {
        this.api = new GitHubAPI()
        this.minAccountAge = config.thresholds.minAccountAge
        this.minMergedPRs = config.thresholds.minMergedPRs
    }

    /**
     * validate contributor's qualification
     * @param {string} username
     * @param {string} owner
     * @param {string} repo
     * @returns {Promise<string>} - validation report
     */
    async validateContributor(username, owner, repo) {
        try {
            console.log(`\nValidating Contributor : ${username}...`)

            // user info
            const user = await this.api.getUser(username)
            const accountAge = this.checkAccountAge(user.created_at)

            // get PR history
            const prs = await this.api.getPRs(owner, repo, username)
            const mergedPRs = prs.filter(pr => pr.state === 'closed' && pr.pull_request?.merged_at)

            // check if user is a contibutor
            const contributors = await this.api.getContributors(owner, repo)
            const isContributor = contributors.some(c => c.login===username)

            const validation = {
                username,
                accountAge,
                totalPRs : prs.length,
                mergedPRs : mergedPRs.length,
                isContributor,
                meetsRequirements : this.checkRequirements(accountAge, mergedPRs.length)
            }

            return this.generateReport(validation)
        }
        catch(error) {
            return `\n Error validating ${username} : ${error.message}`
        }
    }

    /**
     * check account age (in days)
     * @param {string} createdAt
     * @returns {number}
     */
    checkAccountAge(createdAt) {
        return daySince(createdAt)
    }

    /**
     * check if contributor meets requirements
     * @param {number} accountAge
     * @param {number} mergedPRCount
     * @returns {boolean}
     */
    checkRequirements(accountAge, mergedPRCount) {
        return accountAge >= this.minAccountAge && mergedPRCount >= this.minMergedPRs
    }

    /**
     * generate validation report
     * @param {object} validation
     * @returns {string} - formatted report
     */
    generateReport(validation) {
        let report = formatHeader(`CONTRIBUTOR VALIDATION : ${validation.username}`)

        const accountAgeStatus = validation.accountAge >= this.minAccountAge ? 'valid' : 'invalid'
        const prStatus = validation.mergedPRCount >= this.minMergedPRs ? 'valid' : 'invalid'
        const contributorStatus = validation.isContributor ? 'valid' : 'invalid'

        report += `\nAccount Age : ${validation.accountAge} days ${accountAgeStatus}`
        report += `\nTotal PRs : ${validation.totalPRs}`
        report += `\nMerged PRs : ${validation.mergedPRs} ${prStatus}`
        report += `\nIs Contributor : ${validation.isContributor ? 'Yes' : 'No'} ${contributorStatus}`

        report += '\n'+ '='.repeat(50)


        if (validation.meetsRequirements) {
            report += '\n\nSTATUS : QUALIFIED'
            report += '\nThis user meets all requirements to work on issues.'
        }
        else {
            report += '\n\nSTATUS : NOT QUALIFIED'
            report += '\nRequirements :'

            if (validation.accountAge < this.minAccountAge) {
                report += `\n   • Account must be at least ${this.minAccountAge} days old`
            }
            if (validation.mergedPRCount < this.minMergedPRs) {
                report += `\n   • Must have at least ${this.minMergedPRs} merged PR(s)`
            }
        }

        return report + '\n'
    }
}

module.exports = ContributorAnalyzer
