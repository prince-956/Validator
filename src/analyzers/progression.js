const GitHubAPI = require('../api/github')
const {formatHeader, formatSubheader} = require('../utils/formatters')

class ProgressionAnalyzer {
    constructor() {
        this.api = new GitHubAPI()
        this.levels = {
            new : {min:0, max:0, name:'New Contributor'},
            junior : {min:1, max:5, name:'Junior Contributor'},
            regular : {min:6, max:20, name:'Regular Contributor'},
            advanced : {min:21, max:Infinity, name:'Advanced Contributor'}
        }
    }

    /**
     * analyze contributor progression
     * @param {string} username - github username
     * @param {string} owner - repo owner
     * @param {string} repo - repo name
     * @returns {Promise<string>} - progression report
     */
    async analyzeContributor(username, owner, repo) {
        try {
            console.log(`\nAnalyzing progression for ${username}...`)

            // get user's PRs
            const prs = await this.api.getUserPRs(owner, repo, username)
            const mergedPRs = prs.filter(pr => pr.state === 'closed' && pr.pull_request?.merged_at)

            // determine level
            const level = this.determineLevel(mergedPRs.length)

            // get recommended issues
            const recommendations = await this.recommendIssues(owner, repo, level)

            return this.generateReport(username, mergedPRs.length, level, recommendations)
        }
        catch(error) {
            return `\nError analyzing progression : ${error.message}`
        }
    }

    /**
     * determine contributor level based on merged PRs
     * @param {number} mergedPRCount
     * @returns {object} - level info
     */
    determineLevel(mergedPRCount) {
        if (mergedPRCount === 0) return this.levels.new
        if (mergedPRCount <= 5) return this.levels.junior
        if (mergedPRCount <= 20) return this.levels.regular
        return this.levels.advanced
    }

    /**
     * recommend appropriate issues based on level
     * @param {string} owner - repo owner
     * @param {string} repo - repo name
     * @param {object} level - contributor level
     * @returns {Promise<Array>} - recommended issues
     */
    async recommendIssues(owner, repo, level) {
        try {
            const issues = await this.api.getIssues(owner, repo)

            // filter based on level
            let suitable = []

            if (level.name === 'New Contributor') {
                // new contributor : good-first-issue
                suitable = issues.filter(
                    issue => issue.labels.some(l =>
                        l.name.toLowerCase().includes('good first issue')) && !issue.assignee
                )
            }
            else if (level.name === 'Junior Contributor') {
                // junior contributor : help-wanted or documentation
                suitable = issues.filter(
                    issue => issue.labels.some(l =>
                        l.name.toLowerCase().includes('help wanted') || l.name.toLowerCase().includes('documentation')
                    ) && !issue.assignee
                )
            }
            else {
                // regular / advanced : any unassigned issue
                suitable = issues.filter(issue => !issue.assignee)
            }


            // return top 3
            return suitable.slice(0, 3).map(issue => ({
                number : issue.number,
                title : issue.title,
                labels : issue.labels.map(l => l.name)
            }))
        }
        catch(error) {
            return []
        }   
    }

    /**
     * generate progression report
     * @param {string} username
     * @param {number} mergedPRs
     * @param {object} level - current level
     * @param {Array} recommendations - recommended issues
     * @returns {string} - formatted report
     */
    generateReport(username, mergedPRs, level, recommendations) {
        let report = formatHeader(`DEVELOPER PROGRESSION : ${username}`)

        report += `\nMerged PRs : ${mergedPRs}`
        report += `\nCurrent Level : ${level.name}`

        if (level.name !== 'Advanced Contributor') {
            const nextLevel = this.getNextLevel(level.name)
            const prsNeeded = nextLevel.min - mergedPRs
            if (prsNeeded > 0) {
                report += `\nPRs to next level (${nextLevel.name}) : ${prsNeeded}`
            }
        }

        if (recommendations.length > 0) {
            report += formatSubheader('\nRECOMMENDED NEXT ISSUES');
            recommendations.forEach((issue, index) => {
                report += `\n\n  ${index + 1}. #${issue.number} : ${issue.title}`
                if (issue.labels.length > 0) {
                    report += `\n   Labels: ${issue.labels.join(', ')}`
                }
            })
        } else {
            report += '\n\n No suitable issues available at the moment.'
            report += '\n   Check back later or browse all open issues.'
        }

        return report + '\n'
    }

    /**
     * Get next level information
     * @param {string} currentLevelName
     * @returns {object} - next level
     */
    getNextLevel(currentLevelName) {
        if (currentLevelName === 'New Contributor') return this.levels.junior
        if (currentLevelName === 'Junior Contributor') return this.levels.regular
        if (currentLevelName === 'Regular Contributor') return this.levels.advanced
        return this.levels.advanced;
    }
}

module.exports = ProgressionAnalyzer