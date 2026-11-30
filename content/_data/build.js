// Build date (YYYY-MM-DD, UTC) for "Last updated" lines on Privacy and Terms.
module.exports = () => ({ date: new Date().toISOString().slice(0, 10) });
