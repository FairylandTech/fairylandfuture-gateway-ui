/* 由 design/tools/render-screens.mjs 根据 design/canvas/Audit-logs-empty.dc.html 生成,不要手改。 */
DCR.define("Audit-logs-empty", {
title: "Audit logs · empty",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"AuditLogs\" view=\"empty\" hint-size=\"100%,640px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
