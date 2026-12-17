const Sequencer = require('@jest/test-sequencer').default;

/** Runs the spec files in file-name order (01-…, 02-…): later files use the data 02-seed creates. */
class ByFileName extends Sequencer {
  sort(tests) {
    return [...tests].sort((a, b) => a.path.localeCompare(b.path));
  }
}

module.exports = ByFileName;
