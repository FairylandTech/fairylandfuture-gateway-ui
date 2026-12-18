/* 由 design/tools/render-screens.mjs 根据 design/canvas/Site-settings-empty.dc.html 生成,不要手改。 */
DCR.define("Site-settings-empty", {
title: "Site settings · empty",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SiteSettings\" view=\"empty\" hint-size=\"100%,700px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
