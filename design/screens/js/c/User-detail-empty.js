/* 由 design/tools/render-screens.mjs 根据 design/canvas/User-detail-empty.dc.html 生成,不要手改。 */
DCR.define("User-detail-empty", {
title: "User detail · empty",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"UserDetail\" view=\"empty\" hint-size=\"100%,700px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
