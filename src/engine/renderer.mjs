// Backend contract: a frame goes in, drawing and resource release stay in the backend.
export function createRenderer(backend){
 if(typeof backend.render!=='function')throw new TypeError('render backend required');
 return Object.freeze({render(frame){if(frame)return backend.render(frame)},release(){backend.release?.()}});
}
