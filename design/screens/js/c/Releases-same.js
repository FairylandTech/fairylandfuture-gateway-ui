/* 由 design/tools/render-screens.mjs 根据 design/canvas/Releases-same.dc.html 生成,不要手改。 */
DCR.define("Releases-same", {
title: "Upload · same content, nothing published",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SiteReleases\" upload=\"same\" hint-size=\"100%,960px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
