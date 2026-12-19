const mongoose = require("mongoose");

// Request bodies come from untrusted JSON: anything that should be text is forced to a
// trimmed string so objects such as { "$ne": null } can never reach a database query.
const str = (value) => (typeof value === "string" ? value.trim() : "");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

module.exports = { str, isValidId };
