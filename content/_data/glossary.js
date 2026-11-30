// The Glossary page's rows: the same list the site's pop-up definitions use (public/assets/js/glossary.js).
const path = require("path");
const file = path.join(__dirname, "../../public/assets/js/glossary.js");
module.exports = () => {
  delete require.cache[require.resolve(file)];
  return require(file).TERMS;
};
