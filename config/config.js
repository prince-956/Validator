require('dotenv').config()

module.exports = {
    // github api configuration-----------------------
    github : {
        token : process.env.GITHUB_TOKEN,
        org : process.env.GITHUB_ORG || 'hiero-ledger',
        baseURL : 'https://api.github.com'
    },

    // analysis thresholds-----------------------
    thresholds : {
        staleDays : parseInt(process.env.STALE_DAYS_TRESHOLD) || 30,
        minAccountAge : parseInt(process.env.MIN_ACCOUNT_AGE_DAYS) || 7,
        minMergedPRs : 1,
        oldPRDays : parseInt(process.env.OLD_PR_DAYS) || 14
    },

    // repos to analyze----------------
    repos : [
        'hiero-sdk-js',
        'hiero-sdk-go',
        'solo',
        'hiero-consensus-node',
        'hiero-mirror-node'
    ]
}