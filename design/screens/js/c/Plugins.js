/* 由 design/tools/render-screens.mjs 根据 design/canvas/Plugins.dc.html 生成,不要手改。 */
DCR.define("Plugins", {
title: "Plugins (placeholder)",
lang: "en",
defaults: {"scheme":"iris","mode":"light"},
template: "<div class=\"gw\" data-scheme=\"{{scheme}}\" data-mode=\"{{mode}}\" data-role=\"{{role}}\" data-view=\"{{view}}\" lang=\"{{lang}}\">\n<div class=\"app\">\n<div class=\"sd-slot\"><dc-import name=\"Sider\" active=\"plugins\" role=\"{{role}}\" lang=\"{{lang}}\" hint-size=\"232px,640px\"></dc-import></div>\n<div class=\"main\">\n<div class=\"hd-slot\"><dc-import name=\"Topbar\" crumbs=\"Administration / Plugins\" active=\"plugins\" role=\"{{role}}\" lang=\"{{lang}}\" mode-pref=\"{{modePref}}\" health=\"{{health}}\" palette=\"{{palette}}\" on-mode=\"{{setMode}}\" on-lang=\"{{setLang}}\" hint-size=\"100%,56px\"></dc-import></div>\n<main class=\"page\">\n<div class=\"ph\">\n<div class=\"ph-t\"><div class=\"row g12\"><h1 class=\"h1\">Plugins</h1><span class=\"tag\">Soon</span></div><p class=\"t2\">Reserved for a later release. Nothing can be configured here yet.</p></div>\n</div>\n<section class=\"card\"><div class=\"card-b col\" style=\"gap: 24px; max-width: 880px\">\n<div class=\"row top g16\"><svg class=\"i t3\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.build}}\"></path></svg><div class=\"col g4\"><h2 class=\"h2\">What this page will do</h2><p class=\"t2\">Admins will set the plugins that apply to the whole gateway by default. Every site, and every single rule, can then decide what to do with each default.</p></div></div>\n<div class=\"grid3\">\n<div class=\"rule\"><div class=\"rule-b\"><span class=\"row\"><svg class=\"i\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.arrowDown}}\"></path></svg><b>Inherit</b></span><span class=\"t2\">Use the gateway default as it is. This is what happens when nothing is set.</span></div></div>\n<div class=\"rule\"><div class=\"rule-b\"><span class=\"row\"><svg class=\"i\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.edit}}\"></path></svg><b>Override</b></span><span class=\"t2\">Keep the plugin, but with different settings for this site or rule.</span></div></div>\n<div class=\"rule\"><div class=\"rule-b\"><span class=\"row\"><svg class=\"i\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.stop}}\"></path></svg><b>Disable</b></span><span class=\"t2\">Turn the plugin off for this site or rule only.</span></div></div>\n</div>\n</div></section>\n</main>\n</div>\n</div>\n\n</div>",
logic: function (DCLogic) {
class Component extends DCLogic {
_b(){
const s=this.state||{},p=this.props||{};
const pref=s.mode??p.mode??'light';
let mode=pref;
if(pref==='system'){mode=(typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';}
const lang=s.lang??p.lang??'en';
return {scheme:p.scheme??'iris',mode:mode,modePref:pref,lang:lang,zh:lang==='zh',role:p.role??'admin',view:p.view??'normal',health:p.health??'ok',palette:p.palette??'',
setMode:(m)=>this.setState({mode:m}),setLang:(l)=>this.setState({lang:l})};
}
_I(){return {"arrowDown":"M862 465.3h-81c-4.6 0-9 2-12.1 5.5L550 723.1V160c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v563.1L255.1 470.8c-3-3.5-7.4-5.5-12.1-5.5h-81c-6.8 0-10.5 8.1-6 13.2L487.9 861a31.96 31.96 0 0048.3 0L868 478.5c4.5-5.2.8-13.2-6-13.2z","build":"M916 210H376c-17.7 0-32 14.3-32 32v236H108c-17.7 0-32 14.3-32 32v272c0 17.7 14.3 32 32 32h540c17.7 0 32-14.3 32-32V546h236c17.7 0 32-14.3 32-32V242c0-17.7-14.3-32-32-32zm-504 68h200v200H412V278zm-68 468H144V546h200v200zm268 0H412V546h200v200zm268-268H680V278h200v200z","edit":"M257.7 752c2 0 4-.2 6-.5L431.9 722c2-.4 3.9-1.3 5.3-2.8l423.9-423.9a9.96 9.96 0 000-14.1L694.9 114.9c-1.9-1.9-4.4-2.9-7.1-2.9s-5.2 1-7.1 2.9L256.8 538.8c-1.5 1.5-2.4 3.3-2.8 5.3l-29.5 168.2a33.5 33.5 0 009.4 29.8c6.6 6.4 14.9 9.9 23.8 9.9zm67.4-174.4L687.8 215l73.3 73.3-362.7 362.6-88.9 15.7 15.6-89zM880 836H144c-17.7 0-32 14.3-32 32v36c0 4.4 3.6 8 8 8h784c4.4 0 8-3.6 8-8v-36c0-17.7-14.3-32-32-32z","stop":"M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm0 820c-205.4 0-372-166.6-372-372 0-89 31.3-170.8 83.5-234.8l523.3 523.3C682.8 852.7 601 884 512 884zm288.5-137.2L277.2 223.5C341.2 171.3 423 140 512 140c205.4 0 372 166.6 372 372 0 89-31.3 170.8-83.5 234.8z"};}
renderVals(){return Object.assign({},this._b(),{role:'admin',I:this._I()});}
}
return Component;
}
});
