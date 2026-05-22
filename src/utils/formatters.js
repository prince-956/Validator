/**
 * format a section header
 * @param {string} title
 * @returns {string}
 */
function formatHeader(title) {
    const line = '='.repeat(50)

    return '\n${title}\n${line}'
}

/**
 * format subheader
 * @param {string} title
 * @returns {string}
 */
function formatSubheader(title) {
    const line = '-'.repeat(title.length)

    return `\n${title}\n${line}`
}

/**
 * format a list item with bullet
 * @param {string} text
 * @param {string} bullet
 * @returns {string}
 */
function formatListItem(text, bullet='•') {
    return `    ${bullet} ${text}`
}

/**
 * format a numbered item
 * @param {number} number - item number
 * @param {string} text - utem text
 * @returns {string}
 */
function formatNumberedItem(number, text) {
    return `    ${number}. ${text}`
}

/**
 * format statistics in a box
 * @param {object} stats - statastics object
 * @return {string}
 */
function formatStats(stats) {
    let output = '\n SUMMARY:\n'

    for (const [key, value] of Object.entries(stats)) {
        output += ` ${key} : ${value}\n`
    }

    return output
}

/**
 * create simple table
 * @param {Array} headers
 * @param {Array} rows - array of arrays
 * @returns {string}
 */
function formatTable(headers, rows) {
    // calculate column widths
    const widths = headers.map((h, i) => {
        const columnValues = rows.map(row => String(row[i] || ''))

        return Math.max(h.length, ...columnValues.map(v => v.length))
    })

    // create header row
    let table = '\n'
    table += headers.map((h, i) => h.padEnd(widths[i])).join(' | ') + '\n'
    table += widths.map(w => '-'.repeat(w)).join('-+-') + '\n'

    // create data rows
    rows.forEach(row => {
        table += row.map((cell, i) => String(cell || '')).padEnd(widths[i]).join(' | ')
    })

    return table
}


module.exports = {
    formatHeader,
    formatSubheader,
    formatListItem,
    formatNumberedItem,
    formatStats,
    formatTable
}