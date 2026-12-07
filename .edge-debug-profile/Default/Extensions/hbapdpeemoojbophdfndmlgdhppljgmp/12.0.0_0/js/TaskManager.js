var TaskManager = function( params ){
  this.queue = [];
  // default interval
  this.interval = 1000;
  this.onEnd = function(){};
  this.timer = null;
  this.pristine = true;
  this.init(params);
};


TaskManager.prototype.init = function( params ){
  var self = this;
  this.interval = params.interval > 0 ? params.interval : 1000;
  if (params.onEnd) this.onEnd = params.onEnd;
  this.start();
};


TaskManager.prototype.push = function( task ){
  this.pristine = false;
  var last = this.queue[ this.queue.length - 1 ];
  var timestamp = last? last.timestamp + this.interval : Date.now();
  this.queue.push({
    timestamp: timestamp,
    task: task
  });
  this.ended = false;
  this.start();   // a no-op while the timer runs
};


TaskManager.prototype.processQueue = function(){
  var item = this.queue[0];
  if (!item) {
    // the queue is done: the timer stops (it ticked for the life of the tab) and onEnd is told once
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (!this.pristine && !this.ended && typeof this.onEnd === 'function') { this.ended = true; this.onEnd(); }
    return;
  }
  var now = Date.now();
  if ( now < item.timestamp) return;
  var task = this.queue.shift().task;
  if (typeof task === 'function') task();
};


TaskManager.prototype.stop = function(){
  this.queue = [];
  if (this.timer) {
    clearInterval(this.timer);
    this.timer = null;
  }
};


TaskManager.prototype.start = function(){
  if (this.timer) return;
  var self = this;
  this.processQueue();
  this.timer = setInterval(function(){
    self.processQueue();
  }, this.interval);
};
