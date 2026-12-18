/* 由 design/tools/render-screens.mjs 根据 design/canvas/Rules-leave.dc.html 生成,不要手改。 */
DCR.define("Rules-leave", {
title: "Rules · leaving with unsaved changes",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SiteRules\" modal=\"leave\" hint-size=\"100%,1560px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
