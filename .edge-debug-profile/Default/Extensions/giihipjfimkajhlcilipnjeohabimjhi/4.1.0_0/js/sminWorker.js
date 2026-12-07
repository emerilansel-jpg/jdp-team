self.importScripts('/lib/diff.min.js');

self.onmessage = function(e) {
	var diffs = Diff.diffLines(e.data[0], e.data[1]);
	postMessage(diffs); 
};