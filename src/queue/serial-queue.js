export class SerialQueue {
  #tails = new Map();
  #active = 0;
  constructor({concurrency=4}={}) { this.concurrency=Math.max(1,concurrency); }
  run(key, task) {
    const previous=this.#tails.get(key)??Promise.resolve();
    const next=previous.catch(()=>{}).then(async()=>{
      while(this.#active>=this.concurrency) await new Promise(resolve=>setTimeout(resolve,10));
      this.#active++;
      try{return await task();}finally{this.#active--;}
    });
    this.#tails.set(key,next);
    void next.finally(()=>{if(this.#tails.get(key)===next)this.#tails.delete(key);});
    return next;
  }
  get size(){return this.#tails.size;}
}
