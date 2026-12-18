/* 由 design/tools/render-screens.mjs 根据 design/canvas/Site-delete.dc.html 生成,不要手改。 */
DCR.define("Site-delete", {
title: "Delete site · type the name",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SiteSettings\" modal=\"delete\" hint-size=\"100%,1000px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
