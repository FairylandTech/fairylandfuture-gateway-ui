/* 由 design/tools/render-screens.mjs 根据 design/canvas/KeyOnce.dc.html 生成,不要手改。 */
DCR.define("KeyOnce", {
title: "Show-once key dialog",
lang: "en",
defaults: {"kind":"api","keyName":"ci-deploy"},
template: "<div class=\"gwp modal\" style=\"margin-top: 0; top: 24px\" role=\"alertdialog\" aria-modal=\"true\" aria-labelledby=\"once-t\">\n<div class=\"modal-t\"><svg class=\"i tok\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.checkCircleFill}}\"></path></svg><span id=\"once-t\">{{title}}</span></div>\n<div class=\"modal-b\">\n<div class=\"alert alert-wn\"><svg class=\"i\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.exclamationCircleFill}}\"></path></svg><div class=\"alert-b\"><b>The full key is shown only this once</b><span>Copy it now and keep it somewhere safe. After you close this dialog, only its first characters stay visible.</span></div></div>\n<div class=\"fi\"><span class=\"lbl\">{{label}}</span><div class=\"keybox\"><code>{{value}}</code><button class=\"btn btn-d btn-sm\" onClick=\"{{copy}}\"><svg class=\"i\" viewBox=\"64 64 896 896\" aria-hidden=\"true\"><path d=\"{{I.copy}}\"></path></svg>{{copyL}}</button></div></div>\n<div class=\"fi\"><span class=\"lbl\">Example</span><pre class=\"code\" style=\"margin: 0\">{{example}}</pre></div>\n</div>\n<div class=\"modal-f\"><button class=\"btn btn-p\" onClick=\"{{done}}\">I’ve saved it</button></div>\n</div>",
logic: function (DCLogic) {
class Component extends DCLogic {
_I(){return {"checkCircleFill":"M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm193.5 301.7l-210.6 292a31.8 31.8 0 01-51.7 0L318.5 484.9c-3.8-5.3 0-12.7 6.5-12.7h46.9c10.2 0 19.9 4.9 25.9 13.3l71.2 98.8 157.2-218c6-8.3 15.6-13.3 25.9-13.3H699c6.5 0 10.3 7.4 6.5 12.7z","copy":"M832 64H296c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h496v688c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8V96c0-17.7-14.3-32-32-32zM704 192H192c-17.7 0-32 14.3-32 32v530.7c0 8.5 3.4 16.6 9.4 22.6l173.3 173.3c2.2 2.2 4.7 4 7.4 5.5v1.9h4.2c3.5 1.3 7.2 2 11 2H704c17.7 0 32-14.3 32-32V224c0-17.7-14.3-32-32-32zM350 856.2L263.9 770H350v86.2zM664 888H414V746c0-22.1-17.9-40-40-40H232V264h432v624z","exclamationCircleFill":"M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm-32 232c0-4.4 3.6-8 8-8h48c4.4 0 8 3.6 8 8v272c0 4.4-3.6 8-8 8h-48c-4.4 0-8-3.6-8-8V296zm32 440a48.01 48.01 0 010-96 48.01 48.01 0 010 96z"};}
componentWillUnmount(){clearTimeout(this._tt);}
renderVals(){
const p=this.props||{},s=this.state||{};
const api=(p.kind??'api')==='api';
const value=api?'gwk_3fK9dQx7Lm2VtYb8RzN4cHs6WpAe1uJg':'gsk_7Qm2xT9bLc4VnD8sKf1ZrW6yHp3EaUj5';
const name=p.keyName||'ci-deploy';
return {I:this._I(),title:(api?'API key':'Access key')+' “'+name+'” created',label:api?'API key':'Access key',value:value,
example:api?'curl -H "Authorization: Bearer '+value+'" \\\n  https://gateway.example.com/api/v1/me':'curl -H "X-API-Key: '+value+'" \\\n  https://acme.portal.example.net/api/',
copyL:s.copied?'Copied':'Copy',
copy:()=>{try{if(navigator.clipboard)navigator.clipboard.writeText(value).catch(()=>{});}catch(e){}this.setState({copied:true});clearTimeout(this._tt);this._tt=setTimeout(()=>this.setState({copied:false}),2000);},
done:()=>{if(p.onDone)p.onDone();}};
}
}
return Component;
}
});
