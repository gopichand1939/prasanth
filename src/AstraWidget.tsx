import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { assistantLanguages, assistantRouteAliases, localFallbackReplies, localFocusReplies } from './assistantLanguages'

type Message={from:'buddy'|'you';text:string}
type Props={onNavigate:(path:string)=>void;onOpenMenu:()=>void}
type RecognitionEvent={resultIndex:number;results:ArrayLike<{0:{transcript:string};isFinal:boolean}>}
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onresult:((event:RecognitionEvent)=>void)|null;onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void}
type SpeechWindow=Window&{SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition}
const initial='Hey Prashanth! How can I help you today? Ask me what you’re thinking about, tell me what you need, or say a page name and I’ll open it.'
const labels:Record<string,string>={'/':'Home','/journey':'My Journey','/about':'About Me','/daily-life':'Daily Life','/subjects':'Subjects and Skills','/curiosity':'Science and Space','/projects':'Projects and Memories','/progress':'Progress','/tests':'Test Studio','/future':'Dreaming Forward'}
const menuTerms=['taskbar','sidebar','navigation','menu','मेनू','मेन्यू','మेनూ','பட்டியல்','மெனு','মেনু','তালিকা','મેનુ','ಮೆನು','മെനു','ਪੱਟੀ','مینو','ମେନୁ']
const openTerms=['open','show','go to','take me to','navigate to','खोलो','खोलें','दिखाओ','చూపించు','తెరువు','తెరవండి','திற','காட்டு','খোলো','খুলুন','দেখাও','ખોલો','બતાવો','उघडा','દाखवा','ತೆರೆ','ತೋರಿಸು','തുറക്കുക','കാണിക്കൂ','ਖੋਲ੍ਹੋ','دکھائیں','کھولو','खोल्नुहोस्','ଖୋଲନ୍ତୁ','দেখুৱাওক']
const testWords=['test','exam','quiz','परीक्षा','టెస్ట్','పరీక్ష','தேர்வு','পরীক্ষা','પરીક્ષા','चाचणी','ಪರೀಕ್ಷೆ','പരീക്ഷ','ਟੈਸਟ','امتحان','ପରୀକ୍ଷା']
function availableSpeechVoices():Promise<SpeechSynthesisVoice[]>{
 const synth=window.speechSynthesis;const ready=synth.getVoices();if(ready.length)return Promise.resolve(ready)
 return new Promise(resolve=>{let finished=false;const done=()=>{if(finished)return;finished=true;window.clearTimeout(timer);synth.removeEventListener('voiceschanged',changed);resolve(synth.getVoices())};const changed=()=>{if(synth.getVoices().length)done()};const timer=window.setTimeout(done,1400);synth.addEventListener('voiceschanged',changed)})
}
function routeCommand(raw:string){
 const text=raw.normalize('NFC').toLocaleLowerCase().trim()
 const opening=openTerms.some(term=>text.includes(term))
 const asksMenu=menuTerms.some(term=>text.includes(term))
 const directMenu=menuTerms.some(term=>text.trim()===term||text.trim()===`open ${term}`)
 if(asksMenu&&(opening||directMenu))return {kind:'menu' as const}
 for(const [path,terms] of Object.entries(assistantRouteAliases)){
  const hasTerm=terms.some(term=>text.includes(term.normalize('NFC').toLocaleLowerCase()))
  if(hasTerm&&(opening||terms.some(term=>text.trim()===term.toLocaleLowerCase())))return {kind:'page' as const,path}
 }
 return null
}
function detectReplyLanguage(text:string,preferred:string){
 if(/[\u0c00-\u0c7f]/.test(text))return 'te-IN';if(/[\u0b80-\u0bff]/.test(text))return 'ta-IN';if(/[\u0c80-\u0cff]/.test(text))return 'kn-IN';if(/[\u0d00-\u0d7f]/.test(text))return 'ml-IN';if(/[\u0a80-\u0aff]/.test(text))return 'gu-IN';if(/[\u0a00-\u0a7f]/.test(text))return 'pa-IN';if(/[\u0b00-\u0b7f]/.test(text))return 'or-IN';if(/[\u0980-\u09ff]/.test(text))return preferred==='as-IN'?'as-IN':'bn-IN';if(/[\u0600-\u06ff]/.test(text))return preferred==='sd-IN'?'sd-IN':'ur-IN';if(/[\u0900-\u097f]/.test(text))return ['hi-IN','mr-IN','ne-IN','sa-IN','doi-IN','mai-IN','brx-IN'].includes(preferred)?preferred:'hi-IN';if(/[a-zA-Z]/.test(text))return 'en-IN';return preferred
}
const localizedReplies:Record<string,Record<string,string>>={
 'en-IN':{hello:'Hi! What are you curious about today?',space:'Space fact: sunlight takes about eight minutes to reach Earth. What would you like to know next?',math:'Let’s solve it one step at a time. Tell me the topic, and I can give you a small hint.',english:'I can help with grammar and writing practice. Tell me the rule or sentence you are working on.',science:'Science starts with noticing. Tell me what you observed, and we can explore the idea safely.',nda:'That is a meaningful future goal. Right now, strong school learning, teamwork, kindness, and healthy activity are good steps.',thanks:'You’re welcome! Keep your curiosity glowing!',unknown:'I can help with page navigation and a few learning topics while staying local. I don’t know that answer yet. Try asking about space, maths, grammar, science, or the site pages.'},
 'hi-IN':{hello:'नमस्ते! आज आप किस बारे में जानना चाहते हैं?',space:'अंतरिक्ष की एक रोचक बात: सूर्य का प्रकाश पृथ्वी तक पहुँचने में लगभग आठ मिनट लेता है। आप आगे क्या जानना चाहेंगे?',math:'आइए इसे एक-एक कदम करके समझें। विषय बताइए, मैं एक छोटा संकेत दूँगा।',english:'मैं व्याकरण और लेखन के अभ्यास में मदद कर सकता हूँ। बताइए आप कौन-सा नियम या वाक्य देख रहे हैं।',science:'विज्ञान ध्यान से देखने से शुरू होता है। आपने क्या देखा? हम उस विचार को सुरक्षित रूप से समझेंगे।',nda:'यह एक अच्छा भविष्य का लक्ष्य है। अभी पढ़ाई की मजबूत नींव, टीमवर्क, दयालुता और स्वस्थ गतिविधियाँ अच्छे कदम हैं।',thanks:'आपका स्वागत है! अपनी जिज्ञासा बनाए रखें।',unknown:'मैं पेज खोलने और कुछ पढ़ाई के विषयों में मदद कर सकता हूँ। इस सवाल का जवाब मुझे अभी नहीं पता। अंतरिक्ष, गणित, व्याकरण, विज्ञान या वेबसाइट के पेज के बारे में पूछकर देखें।'},
 'te-IN':{hello:'నమస్తే! ఈ రోజు మీరు దేని గురించి తెలుసుకోవాలనుకుంటున్నారు?',space:'అంతరిక్ష విశేషం: సూర్యకాంతి భూమికి చేరడానికి సుమారు ఎనిమిది నిమిషాలు పడుతుంది. ఇంకా ఏమి తెలుసుకోవాలనుకుంటున్నారు?',math:'దీన్ని ఒక్కో దశగా చూద్దాం. విషయం చెప్పండి, నేను ఒక చిన్న సూచన ఇస్తాను.',english:'వ్యాకరణం, రచన అభ్యాసంలో నేను సహాయం చేయగలను. మీరు చూస్తున్న నియమం లేదా వాక్యం చెప్పండి.',science:'విజ్ఞానం గమనించడం ద్వారా మొదలవుతుంది. మీరు ఏమి గమనించారు? ఆ ఆలోచనను సురక్షితంగా తెలుసుకుందాం.',nda:'అది మంచి భవిష్యత్ లక్ష్యం. ఇప్పుడైతే చదువులో పునాది, కలిసిపని చేయడం, దయ, ఆరోగ్యకరమైన వ్యాయామం మంచి అడుగులు.',thanks:'స్వాగతం! మీ ఆసక్తిని అలాగే కొనసాగించండి.',unknown:'పేజీలు తెరవడంలో, కొన్ని చదువు విషయాల్లో నేను సహాయం చేయగలను. ఈ ప్రశ్నకు సమాధానం నాకు ఇంకా తెలియదు. అంతరిక్షం, గణితం, వ్యాకరణం, విజ్ఞానం లేదా వెబ్‌సైట్ పేజీ గురించి అడగండి.'}
}
function localReply(text:string,language:string){
 const pack=localizedReplies[language]||localizedReplies['en-IN'];const t=text.normalize('NFC').toLocaleLowerCase()
 if(/\b(hi|hello|hey|namaste)\b|नमस्ते|నమస్కారం|வணக்கம்|নমস্কার/.test(t))return pack.hello
 if(/\b(space|planet|star|moon|galaxy|universe|rocket)\b|అంతరిక్షం|వிண்வெளி|वிம்?வெளி|अंतरिक्ष|মহাকাশ/.test(t))return pack.space
 if(/\b(math|mathematics|fraction|algebra)\b|गणित|గణితం|கணிதம்|ગણિત/.test(t))return pack.math
 if(/\b(english|grammar|writing|read)\b|व्याकरण|వ్యాకరణం|இலக்கணம்|ব্যাকরণ/.test(t))return pack.english
 if(/\b(science|physics|chemistry|biology)\b|विज्ञान|శాస్త్రం|அறிவியல்|বিজ্ঞান/.test(t))return pack.science
 if(/\b(nda|army|navy|air force|defence|defense)\b|సైన్యం|सेना/.test(t))return pack.nda
 if(/\b(thank|thanks)\b|ధన్యవాద|நன்றி|धन्यवाद/.test(t))return pack.thanks
 return pack.unknown||localFallbackReplies[language]||localFallbackReplies['en-IN']
}

function Bot({large=false}:{large?:boolean}){return <svg className={`astra-bot ${large?'large':''}`} viewBox="0 0 100 112" role="img" aria-label="A friendly little space robot"><defs><linearGradient id="bot-shell" x1="0" y1="0" x2=".9" y2="1"><stop stopColor="#fffefa"/><stop offset=".65" stopColor="#e8e5e0"/><stop offset="1" stopColor="#bfc3d4"/></linearGradient><linearGradient id="bot-gold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe0a3"/><stop offset="1" stopColor="#d98f39"/></linearGradient></defs><ellipse cx="50" cy="105" rx="25" ry="5" fill="#11152c" opacity=".2"/><g className="astra-arm astra-arm-left"><path d="M24 67Q8 66 7 81" fill="none" stroke="url(#bot-shell)" strokeWidth="10" strokeLinecap="round"/><circle cx="7" cy="84" r="6" fill="url(#bot-gold)"/><path d="M7 82v4m-2-2h4" stroke="#fff5d8" strokeWidth="1.5" strokeLinecap="round"/></g><g className="astra-arm astra-arm-right"><path d="M76 67Q92 65 93 79" fill="none" stroke="url(#bot-shell)" strokeWidth="10" strokeLinecap="round"/><circle cx="93" cy="82" r="6" fill="url(#bot-gold)"/><path d="M93 80v4m-2-2h4" stroke="#fff5d8" strokeWidth="1.5" strokeLinecap="round"/></g><ellipse cx="50" cy="69" rx="30" ry="31" fill="url(#bot-shell)"/><path d="M27 62h46v30H27z" fill="url(#bot-gold)"/><path d="M37 87h26v17H37z" rx="8" fill="url(#bot-shell)"/><rect x="12" y="33" width="76" height="47" rx="22" fill="url(#bot-shell)"/><path d="M20 43q5-7 16-7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85"/><rect x="23" y="42" width="54" height="30" rx="14" fill="#151a34"/><circle cx="39" cy="56" r="4" fill="#9de7ec"/><circle cx="61" cy="56" r="4" fill="#9de7ec"/><path className="astra-mouth" d="M42 64q8 8 16 0" fill="none" stroke="#9de7ec" strokeWidth="2.5" strokeLinecap="round"/><rect x="5" y="47" width="9" height="18" rx="4" fill="url(#bot-gold)"/><rect x="86" y="47" width="9" height="18" rx="4" fill="url(#bot-gold)"/><path d="M50 32V22" stroke="#d19a4f" strokeWidth="3" strokeLinecap="round"/><circle cx="50" cy="18" r="5" fill="#9de7ec"/><circle cx="50" cy="76" r="5" fill="#fff1cb"/><circle cx="50" cy="76" r="2" fill="#c88137"/><path d="M41 98v7m18-7v7" stroke="#d19a4f" strokeWidth="3" strokeLinecap="round"/><path d="M29 80h42" stroke="#fff2ce" strokeWidth="2" opacity=".8"/></svg>}

export default function AstraWidget({onNavigate,onOpenMenu}:Props){
 const [open,setOpen]=useState(false)
 const [muted,setMuted]=useState(()=>localStorage.getItem('astra-muted')==='true')
 const mutedRef=useRef(muted);mutedRef.current=muted
 const language='en-IN'
 const languageRef=useRef(language);languageRef.current=language
 const [focus,setFocus]=useState(()=>localStorage.getItem('astra-focus')==='true')
 const focusRef=useRef(focus);focusRef.current=focus
 const [listening,setListening]=useState(false)
 const [voiceAwake,setVoiceAwake]=useState(false)
 const [heardPreview,setHeardPreview]=useState('')
 const voiceAwakeRef=useRef(voiceAwake);voiceAwakeRef.current=voiceAwake
 const [speaking,setSpeaking]=useState(false)
 const [notice,setNotice]=useState('')
 const [draft,setDraft]=useState('')
 const [thinking,setThinking]=useState(false)
 const [messages,setMessages]=useState<Message[]>([{from:'buddy',text:initial}])
 const messagesRef=useRef(messages);messagesRef.current=messages
 const [voiceReady,setVoiceReady]=useState(true)
 const bottom=useRef<HTMLDivElement>(null)
 const recognizer=useRef<Recognition|null>(null)
 const restartRecognizer=useRef<()=>void>(()=>{})
 const keepListening=useRef(false)
 const lastInterimRef=useRef('')
 const finalBufferRef=useRef('')
 const commitTimerRef=useRef<number|null>(null)
 const restartTimerRef=useRef<number|null>(null)
 const recognizingRef=useRef(false)
 const committedSessionRef=useRef(false)
 const userTypingRef=useRef(false)
 const speakingRef=useRef(false)
 const thinkingRef=useRef(false)
 const welcomed=useRef(false)
 useEffect(()=>{bottom.current?.scrollIntoView({behavior:'smooth',block:'nearest'})},[messages,open])
 useEffect(()=>{const updateLock=(event:Event)=>setFocus(Boolean((event as CustomEvent<boolean>).detail));window.addEventListener('astra-test-lock',updateLock);return()=>window.removeEventListener('astra-test-lock',updateLock)},[])
 useEffect(()=>()=>{keepListening.current=false;recognizer.current?.stop()},[])
 const speak=async(text:string,voiceLanguage=languageRef.current)=>{
  if(muted){if(keepListening.current)window.setTimeout(()=>restartRecognizer.current(),350);return}
  if(!('speechSynthesis'in window)){setVoiceReady(false);return}
  if(keepListening.current)recognizer.current?.stop()
  window.speechSynthesis.cancel();speakingRef.current=true;setSpeaking(true)
  const voices=await availableSpeechVoices();if(mutedRef.current){speakingRef.current=false;setSpeaking(false);if(keepListening.current)window.setTimeout(()=>restartRecognizer.current(),350);return}const locale=voiceLanguage.toLowerCase();const voice=voices.find(item=>item.lang.toLowerCase()===locale)||voices.find(item=>item.lang.toLowerCase().startsWith(locale.slice(0,2)))
  if(!voice){const languageName=assistantLanguages.find(item=>item.code===voiceLanguage)?.name||voiceLanguage;setNotice(`${languageName} text is ready, but this device has no ${languageName} speech voice for Astra. On Windows, open Settings → Time & language → Language & region → ${languageName} → Language options, then install Text-to-speech if it is offered. Restart the browser after installing.`);speakingRef.current=false;setSpeaking(false);if(keepListening.current)window.setTimeout(()=>restartRecognizer.current(),350);return}
  const utterance=new SpeechSynthesisUtterance(text);utterance.lang=voiceLanguage;utterance.voice=voice;utterance.rate=1.08;utterance.pitch=1.06
  utterance.onstart=()=>{speakingRef.current=true;setSpeaking(true)};utterance.onend=()=>{speakingRef.current=false;setSpeaking(false);if(keepListening.current)window.setTimeout(()=>restartRecognizer.current(),400)};utterance.onerror=()=>{speakingRef.current=false;setSpeaking(false);setNotice(`The ${voice.name} voice could not play. Check your device volume and selected audio output.`);if(keepListening.current)window.setTimeout(()=>restartRecognizer.current(),400)}
  window.speechSynthesis.speak(utterance)
 }
 const toggleMute=()=>{const next=!muted;setMuted(next);localStorage.setItem('astra-muted',String(next));if(next&&'speechSynthesis'in window)window.speechSynthesis.cancel()}
 const clearChat=()=>{if('speechSynthesis'in window)window.speechSynthesis.cancel();speakingRef.current=false;setSpeaking(false);setNotice('');setMessages([{from:'buddy',text:initial}])}
 const answer=async(text:string,responseLanguage:string):Promise<string>=>{
  const cmd=routeCommand(text)
  if(cmd?.kind==='menu'){onOpenMenu();return responseLanguage==='te-IN'?'మెనూను తెరుస్తున్నాను.':responseLanguage==='hi-IN'?'मेन्यू खोल रहा हूँ।':'Opening the site menu.'}
  if(cmd?.kind==='page'){onNavigate(cmd.path);return responseLanguage==='te-IN'?`${labels[cmd.path]||'ఆ పేజీ'} తెరుస్తున్నాను.`:responseLanguage==='hi-IN'?`${labels[cmd.path]||'वह पेज'} खोल रहा हूँ।`:`Opening ${labels[cmd.path]||'that page'}.`}
  const normalized=text.normalize('NFC').toLocaleLowerCase()
  const mentionsTest=testWords.some(word=>normalized.includes(word))
  const testActivity=/\b(?:taking|writing|doing|in)\s+(?:a\s+|my\s+|the\s+)?(?:test|exam|quiz)\b|\b(?:test|exam|quiz)\s*time\b|परीक्षा दे|टेस्ट दे|నేను పరీక్ష|పరీక్ష రాస్త|தேர்வு எழுத|பரீட்சை எழுத|আমি পরীক্ষা|পরীক্ষা দিচ্ছি|میں امتحان دے|ಪರೀಕ್ಷೆ ಬರೆಯ|പരീക്ഷ എഴുത|ਮੈਂ ਟੈਸਟ ਦੇ/.test(normalized)
  const liveTest=testActivity||(mentionsTest&&/\b(answer|answers|solve|help|what|give|tell|during|time|question|questions)\b|సమాధానం|பதில்|उत्तर/.test(normalized))
  if(focusRef.current||liveTest){setFocus(true);localStorage.setItem('astra-focus','true');return localFocusReplies[responseLanguage]||localFocusReplies[language]||localFocusReplies['en-IN']}
  try{const result=await fetch('/api/assistant',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:text,language:responseLanguage,history:messagesRef.current.slice(-8),testLock:focusRef.current})});const data=await result.json() as {text?:string;error?:string};if(!result.ok||!data.text)throw new Error(data.error||'Astra could not answer right now.');setNotice('');return data.text}catch(error){setNotice(error instanceof Error?error.message:'Astra could not connect.');return localReply(text,responseLanguage)}
 }
 const sendText=async(raw:string,fromVoice=false)=>{
  const text=raw.trim();if(!text)return
  const responseLanguage=detectReplyLanguage(text,languageRef.current);setMessages(items=>[...items,{from:'you',text}]);if(!fromVoice||!userTypingRef.current){userTypingRef.current=false;setDraft('')}thinkingRef.current=true;setThinking(true);if(keepListening.current)recognizer.current?.stop();const response=await answer(text,responseLanguage);setMessages(items=>[...items,{from:'buddy',text:response}]);thinkingRef.current=false;setThinking(false);speak(response,responseLanguage)
 }
 const send=(event:FormEvent)=>{event.preventDefault();userTypingRef.current=false;sendText(draft)}
 const clearCommitTimer=()=>{if(commitTimerRef.current!==null){window.clearTimeout(commitTimerRef.current);commitTimerRef.current=null}}
 const scheduleRestart=(delay=350)=>{if(restartTimerRef.current!==null)window.clearTimeout(restartTimerRef.current);restartTimerRef.current=window.setTimeout(()=>{restartTimerRef.current=null;restartRecognizer.current()},delay)}
 const handleVoiceTranscript=(rawTranscript:string)=>{
  const text=rawTranscript.trim();if(!text)return
  if(/\b(?:stop\s+(?:astra|astha|aastra|astro|aster|austra|hestra|estra)|(?:astra|astha|aastra|astro|aster|austra|hestra|estra)\s+stop)\b/i.test(text)){
   if('speechSynthesis'in window)window.speechSynthesis.cancel();speakingRef.current=false;setSpeaking(false);voiceAwakeRef.current=false;setVoiceAwake(false);setMessages(items=>[...items,{from:'you',text},{from:'buddy',text:'Okay, paused. Say "Astra" whenever you want me again.'}]);return
  }
  const wakeMatch=text.match(/\b(?:hey\s+|hi\s+|hello\s+|ok\s+|okay\s+)?(?:astra|astha|aastra|astro|aster|austra|hestra|estra)\b[,:\s-]*(.*)$/i)
  if(!voiceAwakeRef.current){
   if(!wakeMatch)return
   voiceAwakeRef.current=true;setVoiceAwake(true)
   const commandAfterWake=(wakeMatch[1]||'').trim()
   if(!commandAfterWake){const ack="Hey Prashanth! I'm listening. What can I help you with?";setMessages(items=>[...items,{from:'you',text},{from:'buddy',text:ack}]);speak(ack,languageRef.current);return}
   sendText(commandAfterWake,true);return
  }
  const cleaned=wakeMatch?(wakeMatch[1]||'').trim():text
  if(cleaned){sendText(cleaned,true)}else if(wakeMatch){const ack="Hey Prashanth! I'm right here listening.";setMessages(items=>[...items,{from:'you',text},{from:'buddy',text:ack}]);speak(ack,languageRef.current)}
 }
 const startListening=()=>{
  if(listening){clearCommitTimer();if(restartTimerRef.current!==null){window.clearTimeout(restartTimerRef.current);restartTimerRef.current=null}lastInterimRef.current='';finalBufferRef.current='';keepListening.current=false;recognizingRef.current=false;voiceAwakeRef.current=false;setVoiceAwake(false);setHeardPreview('');if(!userTypingRef.current)setDraft('');recognizer.current?.stop();setListening(false);return}
  const browser=window as SpeechWindow;const Constructor=browser.SpeechRecognition||browser.webkitSpeechRecognition
  if(!Constructor){setNotice('Voice input is not supported in this browser. You can still type in your language.');return}
  if('speechSynthesis'in window)window.speechSynthesis.cancel();speakingRef.current=false;setSpeaking(false)
  const commitBuffered=()=>{
   clearCommitTimer()
   const full=[finalBufferRef.current,lastInterimRef.current].filter(Boolean).join(' ').trim()
   finalBufferRef.current='';lastInterimRef.current='';setHeardPreview('');if(!userTypingRef.current)setDraft('')
   if(full&&keepListening.current&&!committedSessionRef.current){committedSessionRef.current=true;recognizer.current?.stop();handleVoiceTranscript(full)}
  }
  const startOne=()=>{if(!keepListening.current||speakingRef.current||thinkingRef.current||recognizingRef.current)return;committedSessionRef.current=false;finalBufferRef.current='';lastInterimRef.current='';const current=new Constructor();recognizer.current=current;current.lang=languageRef.current;current.continuous=true;current.interimResults=true
   current.onresult=event=>{if(committedSessionRef.current)return;let finals='';let interim='';for(let i=0;i<event.results.length;i++){const result=event.results[i];const chunk=(result[0]?.transcript||'').trim();if(!chunk)continue;if(result.isFinal){finals+=`${chunk} `}else{interim+=`${chunk} `;if(!voiceAwakeRef.current&&/\b(?:astra|astha|aastra|astro|aster|austra|hestra|estra)\b/i.test(chunk)){voiceAwakeRef.current=true;setVoiceAwake(true)}}}
    finalBufferRef.current=finals.trim();lastInterimRef.current=interim.trim()
    const combined=[finalBufferRef.current,lastInterimRef.current].filter(Boolean).join(' ').trim()
    if(combined){setHeardPreview(combined.slice(-32));if(voiceAwakeRef.current&&!userTypingRef.current)setDraft(combined);if(/\b(?:stop\s+(?:astra|astha|aastra|astro|aster|austra|hestra|estra)|(?:astra|astha|aastra|astro|aster|austra|hestra|estra)\s+stop)\b/i.test(combined)){commitBuffered();return}clearCommitTimer();commitTimerRef.current=window.setTimeout(commitBuffered,2000)}}
   current.onerror=event=>{if(event.error==='no-speech'||event.error==='aborted')return;if(event.error==='not-allowed'||event.error==='service-not-allowed'){clearCommitTimer();lastInterimRef.current='';finalBufferRef.current='';keepListening.current=false;recognizingRef.current=false;voiceAwakeRef.current=false;setVoiceAwake(false);setHeardPreview('');if(!userTypingRef.current)setDraft('');setListening(false);setNotice('Allow microphone access in your browser to use voice input.');return}if(event.error==='audio-capture'){setNotice('No audio from microphone. Check Windows Sound / Microphone privacy settings.');return}setNotice('Reconnecting microphone…')}
   current.onend=()=>{recognizingRef.current=false;clearCommitTimer();const pending=[finalBufferRef.current,lastInterimRef.current].filter(Boolean).join(' ').trim();finalBufferRef.current='';lastInterimRef.current='';setHeardPreview('');if(!userTypingRef.current)setDraft('');if(pending&&keepListening.current&&!committedSessionRef.current&&!speakingRef.current&&!thinkingRef.current){committedSessionRef.current=true;handleVoiceTranscript(pending)}if(keepListening.current&&!speakingRef.current&&!thinkingRef.current)scheduleRestart(300);else if(!keepListening.current){voiceAwakeRef.current=false;setVoiceAwake(false);setListening(false)}}
   try{setNotice('');recognizingRef.current=true;current.start()}catch{recognizingRef.current=false;if(keepListening.current)scheduleRestart(500)}}
  restartRecognizer.current=startOne
  clearCommitTimer();lastInterimRef.current='';finalBufferRef.current='';setNotice('');setHeardPreview('')
  voiceAwakeRef.current=true;setVoiceAwake(true)
  keepListening.current=true;setListening(true);startOne()
 }
 return <div className={`astra-widget ${speaking?'speaking':''} ${listening?'listening-now':''}`}>
  {open&&<section className="astra-panel" aria-label="Astra learning buddy"><header className="astra-header"><div className="astra-avatar"><Bot/></div><div className="astra-title"><b>Astra</b><span>{thinking?'THINKING…':speaking?'SPEAKING TO YOU':listening?(heardPreview?`HEARING: ${heardPreview}`:voiceAwake?'LISTENING (ACTIVE)':'SAY "ASTRA" TO TALK'):'READY TO CHAT'}</span></div><button type="button" className={`astra-focus ${focus?'enabled':''}`} onClick={()=>{const next=!focus;setFocus(next);localStorage.setItem('astra-focus',String(next))}} aria-pressed={focus} title="Keep Astra from answering test questions">{focus?'Test lock on':'Test lock off'}</button><button type="button" className="astra-clear" onClick={clearChat} aria-label="Clear chat" title="Clear chat">Clear</button><button type="button" className="astra-mute" onClick={toggleMute} aria-label={muted?'Turn voice on':'Mute voice'} title={muted?'Turn voice on':'Mute voice'}>{muted?'🔇':'🔊'}</button><button type="button" className="astra-close" onClick={()=>setOpen(false)} aria-label="Close Astra">×</button></header>
   <div className="astra-body"><div className="astra-greeting"><Bot large/><div><strong>Hey, Prashanth!</strong><span>Ask a question or tell me where to go.</span></div></div><div className="astra-messages" aria-live="polite">{messages.map((message,i)=><p className={`astra-message ${message.from}`} key={i}>{message.text}</p>)}{thinking&&<p className="astra-message buddy astra-thinking">Astra is thinking…</p>}<div ref={bottom}/></div>{notice&&<p className="astra-voice-note">{notice}</p>}{!voiceReady&&<p className="astra-voice-note">Speech playback is not available here. Text chat still works.</p>}</div>
   <form className="astra-compose" onSubmit={send}><label className="sr-only" htmlFor="astra-message">Message Astra</label><input id="astra-message" value={draft} onChange={event=>{const val=event.target.value;userTypingRef.current=val.length>0;setDraft(val)}} placeholder="Type a message any time…" autoComplete="off"/><button type="button" className={`astra-mic ${listening?'listening':''}`} onClick={startListening} aria-pressed={listening} aria-label={listening?'Stop continuous voice input':'Start continuous voice input'} title={listening?'Tap to stop listening':'Tap to start voice mode'}>{listening?'■':<svg className="astra-wave-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>}</button><button type="submit" disabled={!draft.trim()||thinking} aria-label="Send message">➤</button></form><div className="astra-privacy">Chat text goes to Gemini · Test Lock keeps questions local · Speaker button mutes voice</div>
  </section>}
  {!open&&listening&&<button type="button" className="astra-mini-stop" onClick={startListening} aria-label="Stop voice control" title="Stop voice control">■ Stop mic</button>}
  <button type="button" className={`astra-launcher ${open?'is-open':''} ${speaking?'speaking':''}`} onClick={()=>{if(!open&&!welcomed.current){welcomed.current=true;speak(initial)}setOpen(!open)}} aria-expanded={open} aria-label={open?'Hide Astra learning buddy':'Open Astra learning buddy'}><span className="astra-launch-orbit"/><Bot/><span className="astra-launch-caption">{speaking?'Talking':listening?(voiceAwake?'Listening':'Say "Astra"'):open?'Close':'Ask Astra'}</span></button>
 </div>
}
