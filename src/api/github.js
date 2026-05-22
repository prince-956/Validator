const config = require('../../config/config')

class GitHubAPI {
    constructor() {
        this.baseURL = config.github.baseURL,
        this.token = config.github.token,
        this.headers = {
            'Authorization' : `Bearer ${this.token}`,
            'Accept' : `application/vnd.github.v3+json`,
            'User-Agent' : 'Hiero-Workflow-Hub'
        }
    }

    /**
     * make a request to github api
     * @param {string} endpoint - api endpoint
     * @returns {Promise<object>}
     */
    async request(endpoint) {
        try {
            const url = `${this.baseURL}${endpoint}`
            const response = await fetch(url, {headers : this.headers})

            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('Resource not found')
                }
                else if (response.status === 403) {
                    throw new console.Error('Rate limit exceeded or access denied');
                }
                else if (response.status === 401) {
                    throw new Error('Invalid authentication token')
                }
                else {
                    throw new Error(`HTTP error! status : ${response.status}`)
                }
            }

            return await response.json()
        }
        catch(error) {
            console.error(`API error : ${error.message}`)
            throw error
        }
    }

    /**
     * get repo information
     * @param {string} owner 
     * @param {string} repo 
     * @returns {Promise<object>}
     */
    async getRepo(owner, repo) {
        return this.request(`/repos/${owner}/${repo}`)
    }

    /**
     * get repo issues
     * @param {string} owner
     * @param {string} repo
     * @param {string} state - issue state (open/closed/..)
     * @param {number} perPage - results per page (max 100 (results per page)) {for more data use pagination}
     * @returns {Promise<Array>} array of issues
     */
    async getIssues(owner, repo, state='open', perPage=100) {
        const issues = await this.request(`/repos/${owner}/${repo}/issues?state=${state}&per_page=${perPage}`)

        return issues.filter(issue => !issue.pull_request)
        // this filters all PRs, becoz github api includes them in issues and have to remove them
    }

    /**
     * get repo PRs
     * @param {string} owner
     * @param {string} repo
     * @param {string} state
     * @param {number} perPage (here max 100 is GitHub api limit)
     * @returns {Promise<object>} array of PRs
     */
    async getPRs(owner, repo, state='open', perPage=100) {
        return this.request(`/repo/${owner}/${repo}/pull?state=${state}&per_page=${perPage}`)
    }

    /**
     * get user info
     * @param {string} username
     * @returns {Promise<Object>}
     */
    async getUser(username) {
        return this.request(`users/${username}`)
    }

    /**
     * get repo contributors
     * @param {string} owner
     * @param {string} repo
     * @returns {Promise<Array>} array of contributors
     */
    async getContributors(owner, repo) {
        return this.request(`/repos/${owner}/${repo}/contributors`)
    }

    /**
     * search issues
     * @param {string} query - search query
     * @returns {Promise<Array>} - search results
     */
    async searchIssues(query) {
        return this.request(`/search/issues?q=${encodeURIComponent(query)}`)
    }

    /**
     * api rate limit status
     * @returns {Promise<Object>}
     */
    async checkRateLimit() {
        return this.request('/rate_limit')
    }

    /**
     * get user's pull requests in a repo
     * @param {string} owner
     * @param {string} repo
     * @param {string} username
     * @returns {Promise<Array>} array od user's PRs
     */
    async getUserPRs(owner, repo, username) {
        const query = `repo:${owner}/${repo} author:${username} is:pr`
        const result = await this.searchIssues(query)

        return result.items || []
    }
}

module.exports = GitHubAPI
