/* 由 design/tools/render-screens.mjs 根据 design/canvas/User-new.dc.html 生成,不要手改。 */
DCR.define("User-new", {
title: "New user",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"Users\" modal=\"new\" hint-size=\"100%,620px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
