/* 由 design/tools/render-screens.mjs 根据 design/canvas/Status.dc.html 生成,不要手改。 */
DCR.define("Status", {
title: "Not found / No access",
lang: "en",
defaults: {"scheme":"iris","mode":"light","role":"admin","kind":"404"},
template: "<div class=\"gw\" data-scheme=\"{{scheme}}\" data-mode=\"{{mode}}\" data-role=\"{{role}}\" data-view=\"{{view}}\" lang=\"{{lang}}\">\n<div class=\"app\">\n<div class=\"sd-slot\"><dc-import name=\"Sider\" active=\"none\" role=\"{{role}}\" lang=\"{{lang}}\" hint-size=\"232px,640px\"></dc-import></div>\n<div class=\"main\">\n<div class=\"hd-slot\"><dc-import name=\"Topbar\" crumbs=\"{{crumbs}}\" active=\"none\" role=\"{{role}}\" lang=\"{{lang}}\" mode-pref=\"{{modePref}}\" health=\"{{health}}\" palette=\"{{palette}}\" on-mode=\"{{setMode}}\" on-lang=\"{{setLang}}\" hint-size=\"100%,56px\"></dc-import></div>\n<main class=\"page\">\n<div class=\"card\" style=\"margin-top: 8px\">\n<sc-if value=\"{{is404}}\" hint-placeholder-val=\"{{true}}\">\n<div class=\"result\"><svg class=\"i t3\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.fileSearch}}\"></path></svg><h1 class=\"result-t\">Page not found</h1><p class=\"result-s\">Nothing lives at this address. The site or page may have been deleted, or it may belong to someone else.</p><div class=\"result-x\"><a class=\"btn btn-p\" href=\"Main.dc.html\">Back to overview</a><a class=\"btn btn-d\" href=\"Sites.dc.html\">View sites</a></div></div>\n</sc-if>\n<sc-if value=\"{{is403}}\" hint-placeholder-val=\"{{false}}\">\n<div class=\"result\"><svg class=\"i twn\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.lock}}\"></path></svg><h1 class=\"result-t\">You don’t have access to this page</h1><p class=\"result-s\">Users, audit logs, plugins and system status are open to admins only. Ask an admin if you need something changed here.</p><div class=\"result-x\"><a class=\"btn btn-p\" href=\"Main.dc.html\">Back to overview</a></div></div>\n</sc-if>\n</div>\n</main>\n</div>\n</div>\n\n</div>",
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
_I(){return {"fileSearch":"M688 312v-48c0-4.4-3.6-8-8-8H296c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8h384c4.4 0 8-3.6 8-8zm-392 88c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8h184c4.4 0 8-3.6 8-8v-48c0-4.4-3.6-8-8-8H296zm144 452H208V148h560v344c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8V108c0-17.7-14.3-32-32-32H168c-17.7 0-32 14.3-32 32v784c0 17.7 14.3 32 32 32h272c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8zm445.7 51.5l-93.3-93.3C814.7 780.7 828 743.9 828 704c0-97.2-78.8-176-176-176s-176 78.8-176 176 78.8 176 176 176c35.8 0 69-10.7 96.8-29l94.7 94.7c1.6 1.6 3.6 2.3 5.6 2.3s4.1-.8 5.6-2.3l31-31a7.9 7.9 0 000-11.2zM652 816c-61.9 0-112-50.1-112-112s50.1-112 112-112 112 50.1 112 112-50.1 112-112 112z","lock":"M832 464h-68V240c0-70.7-57.3-128-128-128H388c-70.7 0-128 57.3-128 128v224h-68c-17.7 0-32 14.3-32 32v384c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V496c0-17.7-14.3-32-32-32zM332 240c0-30.9 25.1-56 56-56h248c30.9 0 56 25.1 56 56v224H332V240zm460 600H232V536h560v304zM484 701v53c0 4.4 3.6 8 8 8h40c4.4 0 8-3.6 8-8v-53a48.01 48.01 0 10-56 0z"};}
renderVals(){
const b=this._b(),k=(this.props||{}).kind??'404';
return Object.assign({},b,{role:k==='403'?'user':b.role,I:this._I(),is404:k==='404',is403:k==='403',crumbs:k==='403'?'No access':'Not found'});
}
}
return Component;
}
});
