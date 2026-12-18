/* 由 design/tools/render-screens.mjs 根据 design/canvas/Login-expired.dc.html 生成,不要手改。 */
DCR.define("Login-expired", {
title: "Session expired → back to sign in",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"Login\" error=\"expired\" hint-size=\"100%,860px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
