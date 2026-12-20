const scenes = [
  ["咖啡店点单","What can I get you?|想点什么？|A latte, please.|get you 常连成 getcha",
  "What size would you like?|想要多大杯？|A small one, please.|would you 常听起来像 wouldja",
  "Is that for here or to go?|堂食还是带走？|To go, thanks.|for 和 to 都轻读，抓 here 和 go",
  "Would you like anything else?|还需要什么吗？|That's all, thanks.|注意 anything else 首尾相连",
  "Can I get your name?|怎么称呼你？|You can call me Lee.|Can I 连起来听，重音落在 name"],
  ["聊聊周末","How was your weekend?|周末过得怎么样？|Great! I went hiking. How about you?|was your 轻读，抓 weekend",
  "What did you do on Sunday?|周日做了什么？|I met a friend. What about you?|did you 常连成 didja",
  "Did you go anywhere nice?|去了什么好地方吗？|We went to a little park.|注意 go 和 anywhere 之间的滑音",
  "What do you usually do for fun?|平时喜欢做什么？|I love cooking. Do you cook?|What do you 常压缩成一小段",
  "Are you free next Saturday?|下周六有空吗？|I think so. What do you have in mind?|抓 free 和 Saturday"],
  ["问路换乘","Where are you headed?|你要去哪儿？|I'm going to the museum.|Where are 常连读",
  "Do you have a transit card?|你有交通卡吗？|No. Where can I get one?|have a 连读，听 transit card",
  "Do you need help with the map?|需要帮忙看地图吗？|Yes. Which line should I take?|with the 轻读",
  "Can you see the blue sign?|能看到蓝色标志吗？|Yes. Do I turn there?|Can you 轻读，抓 blue sign",
  "Do you know where to get off?|知道在哪儿下车吗？|No. Which stop is it?|get off 连起来听"],
  ["酒店入住","Do you have a reservation?|有预订吗？|Yes, it's under Lee.|注意 have a 连读",
  "Could I see your ID?|能看一下证件吗？|Sure. Here you go.|Could I 连读",
  "How long are you staying?|要住多久？|Two nights.|抓 long 和 staying",
  "Would you like breakfast included?|要含早餐吗？|Yes. What time is breakfast?|听 breakfast 和 included",
  "Do you need a late checkout?|需要延迟退房吗？|No, thanks. When is checkout?|need a 连读"]
];
const stops = ["盲听 · 5 分钟","听力解码 · 8 分钟","秒答 · 5 分钟","连续对话 · 8 分钟","卡壳复习 · 4 分钟"];
export function mountRide({escapeHTML:h,voice,chat,stopLesson}) {
  const box=document.createElement("dialog");
  box.id="ride";
  document.body.append(box);
  const key="metro.ride.1";
  let saved=JSON.parse(localStorage.getItem(key)||"null")||{scene:0,stage:0,i:0,log:[],cards:[],hits:0,total:0};
  let s=saved, reveal=false, hint=false, busy=false, token=0, player, timer, draft="", note="";
  const cache=new Map();
  const save=()=>localStorage.setItem(key,JSON.stringify(s));
  const button=(id,label,primary=false)=>`<button class="button ${primary?'':'secondary'}" data-ride="${id}">${label}</button>`;
  const rows=()=>scenes[s.scene].slice(1).map(x=>x.split("|"));
  function current(){
    if(s.stage===4)return s.cards[0]||rows()[0];
    if(s.stage===3 && s.next)return s.next;
    return rows()[(s.i+[0,1,3,0,0,0][s.stage])%5];
  }
  function stop(){
    token++;clearInterval(timer);player?.pause();window.speechSynthesis?.cancel();busy=false;
  }
  function reset(){stop();reveal=hint=false;draft=note="";render()}
  function remember(type){
    const card=[...current().slice(0,4),type];
    if(!s.cards.some(c=>c[0]===card[0]))s.cards.push(card);
    save();
  }
  function render(){
    save();
    const [q,zh,a,tip,type]=current(),talk=s.stage===3,review=s.stage===4;
    const done=s.stage===5;
    box.innerHTML=`<header><b>🚇 地铁听说</b>${button("close","退出")}</header>
    <h2>${scenes[s.scene][0]}</h2>
    <div class="rail">${stops.map((x,i)=>`<button aria-label="${x}" class="${i===s.stage?'here':''}" data-ride="s${i}">${i+1}</button>`).join("")}</div>
    <p>${done?'到站啦！':stops[s.stage]} · ${review?'待复习 '+s.cards.length:done?'本次已结束':(s.i+1)+' / 5'}</p>
    ${done||review&&!s.cards.length?`<h3>${done?'本次小结':'没有待复习的句子'}</h3>
      <p>盲听自评听懂 ${s.hits} / ${s.total} 句 · 已接话 ${s.log.length} 轮</p>
      <p>${h(s.feedback||'下次试着多补充一个细节，再问对方一个问题。')}</p>
      ${s.log.map(([q,a])=>`<p>${h(q)}<br>你 · ${h(a)}</p>`).join("")}
      ${button("new","下一场景 →",true)}`:`
    <section><img src="./train.png" width="80" alt="">
    <div>${button("play","▶ 听一句",true)}${button("slow","慢速")}</div>
    <small role="status">${h(note||type||"戴好耳机，先听再看")}</small></section>
    ${reveal?`<article lang="en"><b>${h(q)}</b><p>${h(zh)}</p>${h(tip)}</article>`:""}
    ${hint?`<article>参考接话<br><b>${h(a)}</b></article>`:""}
    ${talk?`<textarea maxlength="400" rows="2" placeholder="用英语打字回应，可以加一句反问">${h(draft)}</textarea>
      ${button("send",busy?"正在接话…":"发出回答",true)}
      ${button("show","看原文")}${button("hint","接话提示")}
      <p>启用文字 AI 时，本轮对话会发送到已配置的接口。无文字 AI 时使用预设问题。</p>`:
      !reveal?`<p>${s.stage===2?'听完后，给自己 5 秒在心里回答。':'先判断听懂了多少，再核对原文。'}</p>
      ${button("yes",s.stage===2||review?"能接上":"听懂了",true)}${button("no",s.stage===2||review?"卡住了":"没听清")}`:
      `${button("next",review?"继续复习":"下一句 →",true)}${button("keep","加入复习")}`}
    `}
    <footer>建议用时 30 分钟 · 进度保存在本机<br>语音和对话沿用设置中的 API，可能产生费用。</footer>`;
    box.scrollTop=0;
  }
  function status(t){const el=box.querySelector("small");if(el)el.textContent=t}
  async function play(slow){
    stop();const id=token,q=current()[0];
    const end=()=>{
      if(id!==token||s.stage!==2||reveal)return;
      let n=5;status("心里接话 · 5 秒");
      timer=setInterval(()=>{status(--n?'心里接话 · '+n+' 秒':'时间到，核对回答吧');if(!n)clearInterval(timer)},1000);
    };
    status("正在准备声音…");
    try{
      if(!cache.has(q)){
        const blob=await voice(q);
        if(id!==token)return;
        if(!blob)throw Error();
        if(cache.size>=40){const first=cache.keys().next().value;URL.revokeObjectURL(cache.get(first));cache.delete(first)}
        cache.set(q,URL.createObjectURL(blob));
      }
      player=new Audio(cache.get(q));player.playbackRate=slow?.76:1;
      player.onended=end;await player.play();if(id===token)status("AI 语音");
    }catch{
      if(id!==token)return;
      if(!window.speechSynthesis)return status("无法播放，请检查语音设置");
      const u=new SpeechSynthesisUtterance(q);u.lang="en-US";u.rate=slow?.68:.94;u.onend=end;
      u.onerror=()=>{if(id===token)status("播放失败，请检查语音设置")};
      status("AI 语音不可用，已切换系统朗读");speechSynthesis.speak(u);
    }
  }
  async function send(){
    if(!draft.trim())return status("先写一句英语吧");
    stop();busy=true;const id=token;
    const log=[...s.log,[current()[0],draft.trim()]];
    status("正在接话…");box.querySelector("textarea").disabled=true;
    let result;
    try{
      result=await chat(scenes[s.scene][0],log);
      if(!Array.isArray(result)||result.length!==4||!result.every(x=>typeof x==="string"&&x.trim()))throw Error();
    }catch{result=null}
    if(id!==token)return;
    s.log=log;s.i++;s.next=result;
    if(s.i===5){s.feedback=result?.[3];s.stage++;s.i=0}
    reset();
    if(!result){note="文字 AI 不可用，使用预设练习";render()}
  }
  box.oninput=e=>{draft=e.target.value};
  box.onclick=e=>{
    const k=e.target.closest("button")?.dataset.ride;
    if(!k)return;
    if(k==="close"){stop();box.close();return}
    if(/^s\d$/.test(k)){
      const stage=Number(k[1]);if(stage===s.stage)return;
      s.stage=stage;s.i=stage===3?s.log.length:0;
      if(s.i===5){s.log=[];s.next=null;s.i=0;s.feedback=""}
      reset();return;
    }
    if(busy)return;
    if(k==="play"||k==="slow")return play(k==="slow");
    if(k==="send")return send();
    if(k==="new"){s={...s,scene:(s.scene+1)%scenes.length,stage:0,i:0,log:[],next:null,hits:0,total:0,feedback:""};reset();return}
    if(k==="next"){
      if(s.stage===4){
        const c=s.cards.shift();if(!s.mastered)s.cards.push(c);
        if(++s.i>=5||!s.cards.length)s.stage=5;
      }else if(++s.i===5){s.stage++;s.i=s.stage===3?s.log.length:0;if(s.i===5){s.stage++;s.i=0}}
      reset();return;
    }
    stop();
    if(k==="keep"){s.mastered=false;remember("再听一次");note="已加入复习"}
    if(k==="show"){reveal=true;remember("听力")}
    if(k==="hint"){hint=true;remember("接话")}
    if(k==="yes"||k==="no"){
      reveal=true;hint=s.stage>=2;s.mastered=k==="yes";
      if(s.stage===0){s.total++;if(s.mastered)s.hits++}
      if(!s.mastered)remember(s.stage===2?"表达":"听力");
    }
    render();
  };
  box.oncancel=stop;
  document.addEventListener("click",e=>{
    if(!e.target.closest("#start-ride"))return;
    stopLesson();reset();box.showModal();
  });
}
