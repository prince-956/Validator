// JSDoc comment / documentation block
// not compalsary, but use it to make easy read for others..

/** 
 * calculate no. of days since given date
 * @param {string} dateString
 * @returns {number}
*/
function daySince(dateString) {
    const pastDate = new Date(dateString)
    const now = new Date()

    const diffTime = Math.abs(now - pastDate)
    const diffDays = Math.ceil(diffTime / (1000*60*60*24))

    return diffDays
}

/**
 * check if date is older than specified days
 * @param {string} dateString
 * @param {number} days
 * @returns {boolean}
 */
function isOlderThan(dateString, days) {
    return daySince(dateString) > days
}

/**
 * format date
 * @param {string} dateString
 * @returns {string}
 */
function formatDate(dateString) {
    const date = new Date(dateString)

    return date.toLocaleDateString('en-US', {
        year : 'numeric',
        month : 'short',
        day : 'numeric'
    })
}

/**
 * get relative time description
 * @param {string} dateString
 * @returns {string}
 */
function getRelativeTime(dateString) {
    const days = daySince(dateString)

    if (days === 0) return 'today'
    if (days === 1) return 'yesterday'
    if (days < 7) return `${days} days ago`
    if (days < 30) return `${Math.floor(days/7)} weeks ago`
    if (days < 365) return `${Math.floor(days/30)} months ago`
    return `${Math.floor(days/365)} years ago`
}


module.exports = {
    daySince,
    isOlderThan,
    formatDate,
    getRelativeTime
}
