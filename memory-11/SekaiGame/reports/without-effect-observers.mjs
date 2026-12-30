import { GameEngine } from "../src/main/resources/static/js/engine.js";
GameEngine.prototype._invokeEffectHandler = function(handler, context) { return handler(context); };
