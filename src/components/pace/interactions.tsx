import {Pages} from "./pages"
import {useEffect,useState,useRef,type ReactNode,type MouseEvent} from "react"
import {flushSync} from "react-dom"
import {AnimatePresence,Reorder,motion,useDragControls,useMotionValue,useReducedMotion,useTransform,animate} from "motion/react"
import {Bell,ChevronLeft,ChevronRight,GripVertical,Pencil,Trash2,UserRound} from "lucide-react"
import {type PacePromise} from "@/lib/pace"

export function ink(event:MouseEvent<HTMLElement>,change:()=>void){
 const el=event.currentTarget
 const doc=document as Document & {startViewTransition?:(fn:()=>void)=>{ready:Promise<void>}}
 if(!doc.startViewTransition||matchMedia("(prefers-reduced-motion: reduce)").matches){change();return}
 const rect=el.getBoundingClientRect(), x=rect.left+rect.width/2,y=rect.top+rect.height/2
 const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
 const transition=doc.startViewTransition(()=>flushSync(change))
 transition.ready.then(()=>{
  document.documentElement.animate({clipPath:["circle(0px at "+x+"px "+y+"px)","circle("+radius+"px at "+x+"px "+y+"px)"]},
    {duration:590,easing:"cubic-bezier(.27,.7,.17,1)",pseudoElement:"::view-transition-new(root)"})
 }).catch(()=>{})
}
function Wheel({digit}:{digit:string}){
 const ref=useRef<HTMLSpanElement>(null)
 const previous=useRef("0")
 useEffect(()=>{
   const node=ref.current
   if(!node)return
   const old=previous.current
   previous.current=digit
   if(old===digit||matchMedia("(prefers-reduced-motion: reduce)").matches){node.replaceChildren();return}
   const travel=(Number(digit)-Number(old)+10)%10
   const dir=travel>5?-1:1
   const steps=Math.min(travel,10-travel)
   node.replaceChildren(...Array.from({length:steps+1},(_,i)=>{
    const cell=document.createElement("span")
    cell.dataset.n=String((Number(old)+dir*i+10)%10)
    return cell
   }))
   if(dir<0)node.replaceChildren(...Array.from(node.children).reverse())
   const end="translateY(-"+steps+"em)"
   node.style.transform=dir>0?end:"translateY(0)"
   const fx=node.animate({transform:dir>0?["translateY(0)",end]:[end,"translateY(0)"]},{duration:370,easing:"cubic-bezier(.2,.76,.23,1)"})
   return ()=>fx.cancel()
 },[digit])
 return <span className="digit"><span aria-hidden className="wheel" ref={ref} key="wheel" suppressHydrationWarning>{/* the reel is isolated from React text updates */}</span><span className="digitBase">{digit}</span></span>
}
export function Roll({value}:{value:string|number}){
 const str=String(value)
 return <span className="odometer" aria-label={str}>{Array.from(str,(c,i)=>/\d/.test(c)?<Wheel key={str.length-i} digit={c}/>:<span key={str.length-i}>{c}</span>)}</span>
}
export function Decode({text}:{text:string}){
 const [typed,show]=useState({value:text,length:0})
 const letters=Array.from(text)
 useEffect(()=>{
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){show({value:text,length:text.length});return}
  const chars=Array.from(text)
  let length=1
  show({value:text,length})
  const timer=setInterval(()=>{
   show({value:text,length:++length})
   if(length>=chars.length)clearInterval(timer)
  },Math.min(65,Math.max(16,900/chars.length)))
  return ()=>clearInterval(timer)
 },[text])
 return <span className="decode" aria-label={text}><span aria-hidden>{text}</span><span aria-hidden>{letters.slice(0,typed.value===text?typed.length:0).join("")}</span></span>
}
export function DrawTick(){
 return <svg className="drawtick" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"><circle cx="12" cy="12" r="10" pathLength="1"/><path d="m7.5 12 3 3 6-6" pathLength="1"/></svg>
}
const colors=["#deedff","#c7d9f4","#f2f5fa","#badfee","#d2e6ff"]
export function Face({n}:{n:number}){
 const skin=["#9d5636","#e3a673","#6a3626","#c98456","#f5bc8f"][n]
 return <svg aria-hidden viewBox="0 0 48 48" width="100%" height="100%"><circle cx="24" cy="24" r="24" fill={colors[n]}/>
 <path d="M6 48Q8 34 24 34T42 48" fill={["#1c63cf","#10161f","#2360a8","#2d5174","#1c2842"][n]}/>
 <rect x="19" y="28" width="10" height="11" rx="5" fill={skin}/>
 <circle cx="24" cy="22" r="13" fill={skin}/>
 <g fill="#292037">{n===0?<><circle cx="14" cy="12" r="7"/><circle cx="33" cy="11" r="7"/><path d="M11 22Q8 1 28 7Q37 8 37 22L30 13Q21 20 11 22"/></>:n===1?<path d="M10 23Q8 6 23 7L36 5Q42 18 23 16L14 14Z"/>:n===2?<><circle cx="16" cy="12" r="7"/><circle cx="24" cy="10" r="8"/><circle cx="32" cy="12" r="7"/></>:n===3?<path d="M9 17Q13 -2 35 10L39 17Z" fill="#305a92"/>:<path d="M10 28Q4 8 22 6Q42 6 38 32L33 17L22 12L13 22Z"/>}
 <circle cx="19" cy="23" r="1.5"/><circle cx="29" cy="23" r="1.5"/></g>
 <path d="M20 28q4 4 8 0" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/></svg>
}
export function Fan({selected,choose}:{selected?:number;choose:(n?:number)=>void}){
 const [open,setOpen]=useState(false)
 return <div className="avatarBox"><button type="button" className="linkish" aria-expanded={open} onClick={()=>setOpen(!open)}>Choose avatar</button>
 <div className={"fan"+(open?" spread":"")} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
 {colors.map((c,n)=><button key={c} aria-label={"Avatar "+(n+1)} aria-pressed={selected===n} onClick={e=>{if(!open&&matchMedia("(hover:none)").matches&&e.detail){setOpen(true);return}choose(n);setOpen(false)}}><Face n={n}/></button>)}
 <button aria-label="Use initials" onClick={()=>choose(undefined)}><UserRound size={18}/></button>
 </div></div>
}
export function Stack({items}:{items:PacePromise[]}){
 const [expanded,toggle]=useState(false)
 if(!items.length)return <p className="mt-3">No upcoming reminders</p>
 return <Pages items={items} label="briefing">{page=><button className={"pile"+(expanded?" expanded":"")} aria-expanded={expanded} onClick={()=>toggle(!expanded)}>
 <span className="line"><strong>Upcoming · {items.length}</strong><span className="linkish">{expanded?"Collapse":"Expand"}</span></span>
 <span className="notices">{page.map((item,i)=><span key={item.id} className="notice" style={{marginTop:expanded?i*72:0,zIndex:page.length-i,transform:expanded?"none":"translateY("+Math.min(i,2)*8+"px) scale("+ (1-Math.min(i,2)*.06)+")",opacity:expanded||i<3?1:0}}>
 <Bell size={16}/><b>{item.name}</b><small>{item.seconds?new Date(Date.now()+item.seconds*1000).toLocaleString(undefined,{weekday:"short",hour:"numeric",minute:"2-digit"}):"Due now"}</small></span>)}</span>
 </button>}</Pages>
}
export function Depth({days}:{days:{id:string;v:number}[]}){
 const [index,set]=useState(days.length-1)
 const first=useRef(0)
 const move=(step:number)=>set(i=>Math.max(0,Math.min(days.length-1,i+step)))
 return <section className="depth" aria-label="Daily results" onKeyDown={e=>{if(e.key==="ArrowLeft")move(-1);if(e.key==="ArrowRight")move(1)}}>
 <div className="line"><button aria-label="Previous day" disabled={!index} onClick={()=>move(-1)}><ChevronLeft/></button><b aria-live="polite">{new Date(days[index].id+"T12:00:00").toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"})}</b><button aria-label="Next day" disabled={index===days.length-1} onClick={()=>move(1)}><ChevronRight/></button></div>
 <div className="slides" onTouchStart={e=>first.current=e.touches[0].clientX} onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-first.current;if(Math.abs(dx)>32)move(dx<0?1:-1)}}>
 {days.slice(Math.max(0,index-2),index+3).map(({id,v},pos)=>{const i=pos+Math.max(0,index-2);return <button key={id} tabIndex={i===index?0:-1} aria-current={i===index?"date":undefined} onClick={()=>set(i)} style={{transform:"translateX("+((i-index)*106)+"%) scale("+(index===i?1:.87)+")",filter:index===i?"none":"blur(1.6px)",opacity:index===i?1:.62}}><small>{new Date(id+"T12:00:00").toLocaleDateString(undefined,{weekday:"short"})}</small><strong><Roll value={v}/></strong> kept</button>})}
 </div></section>
}

type Row={id:string;title:string;meta:string;icon:ReactNode;open:()=>void;edit:()=>void;remove:()=>void}
function SwipeRow({row,move,opened,reveal,disabled}:{row:Row;move:(step:number)=>void;opened:boolean;reveal:(id:string)=>void;disabled:boolean}){
 const reduced=useReducedMotion()
 const controls=useDragControls()
 const x=useMotionValue(0)
 const width=useTransform(x,[-210,-146,0],[195,146,0])
 const [confirm,ask]=useState(false)
 const [lift,setLift]=useState(false)
 const swiping=useRef(false)
 function settle(show:boolean){
   reveal(show?row.id:"")
   animate(x,show?-146:0,{duration:reduced?0:.19})
 }
 useEffect(()=>{if(!opened){ask(false);animate(x,0,{duration:reduced?0:.18})}},[opened,reduced,x])
 return <Reorder.Item value={row.id} dragListener={false} dragControls={controls}
   layout="position" initial={false} exit={{height:0,marginBottom:0,opacity:0,scaleY:.1,rotateX:68,transition:{duration:reduced?0:.32}}}
   onDragStart={()=>{setLift(true);settle(false)}} onDragEnd={()=>setLift(false)}
   whileDrag={{scale:reduced?1:1.035,boxShadow:"0 18px 36px #20183145",zIndex:10}}
   transition={reduced?{duration:0}:{type:"spring",stiffness:430,damping:36}}
   className={"sortRow"+(lift?" lifted":"")}>
   <motion.div className="tray" style={{width}} aria-hidden={!opened}>
    <button tabIndex={opened?0:-1} onClick={()=>{settle(false);row.edit()}}><Pencil size={16}/>Edit</button>
    <button tabIndex={opened?0:-1} onClick={()=>ask(true)}><Trash2 size={16}/>Delete</button>
   </motion.div>
   <motion.div className="rowFace" style={{x}} drag="x" dragConstraints={{left:-146,right:0}} dragMomentum={false} dragElastic={{left:.24,right:0}}
    onDragStart={()=>{swiping.current=true}} onDragEnd={(_,info)=>{settle(info.velocity.x>360?false:info.velocity.x< -360||x.get() < -64);setTimeout(()=>swiping.current=false,100)}}>
    <button disabled={disabled} className="grip" aria-label={"Move "+row.title} onPointerDown={event=>{if(!disabled)controls.start(event)}} onKeyDown={e=>{if(["ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();move(e.key==="ArrowUp"?-1:1)}}}><GripVertical size={17}/></button>
    <button className="rowOpen" onClick={()=>{if(swiping.current)return;if(opened)settle(false);else row.open()}}>
     <span className="itemIcon">{row.icon}</span><span className="min-w-0"><strong>{row.title}</strong><small>{row.meta}</small></span>
    </button>
    <button className="linkish rowMore" aria-label={"Actions for "+row.title} aria-expanded={opened} onClick={()=>settle(!opened)}>More</button>
   </motion.div>
   {confirm&&<div className="confirmRow"><p>Delete “{row.title}” and its saved details?</p><div className="line">
    <button onClick={()=>settle(false)}>Cancel</button><button onClick={()=>{row.remove();reveal("")}}>Confirm delete</button></div></div>}
 </Reorder.Item>
}
export function Board({rows,save,searching}:{rows:Row[];save:(ids:string[])=>void;searching:boolean}){
 const [opened,reveal]=useState("")
 const ids=rows.map(r=>r.id)
 function move(i:number,step:number){
   if(i+step<0||i+step>=ids.length)return
   const copy=[...ids]
   copy.splice(i+step,0,...copy.splice(i,1));save(copy)
 }
 if(!rows.length&&searching)return <p className="mt-5">No matching targets</p>
 return <div className="board" onKeyDown={e=>{if(e.key==="Escape")reveal("")}}>
 {!!rows.length&&<p className="text-xs text-muted-foreground mb-3">Swipe left for actions.{!searching&&rows.length>1?" Drag the handle to reorder.":""}</p>}
 <Reorder.Group axis="y" values={ids} onReorder={save} style={{perspective:650}} aria-label="Target order">
 <AnimatePresence initial={false}>{rows.map((row,i)=><SwipeRow key={row.id} row={row} disabled={searching||ids.length===1} move={step=>move(i,step)} opened={opened===row.id} reveal={reveal}/>)}</AnimatePresence>
 </Reorder.Group></div>
}

export type QuickAction={label:string;run:()=>void;disabled?:boolean}
export function Slide({name,actions,children,hero=false}:{name:string;actions:QuickAction[];children:ReactNode;hero?:boolean}){
 const reduced=useReducedMotion()
 const x=useMotionValue(0),dragging=useRef(false),root=useRef<HTMLDivElement>(null)
 const [open,setOpen]=useState(false)
 function settle(next:boolean){
  setOpen(next)
  animate(x,next?-148:0,{duration:reduced?0:.18})
 }
 useEffect(()=>{
  if(!open)return
  const close=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))settle(false)}
  document.addEventListener("pointerdown",close)
  return()=>document.removeEventListener("pointerdown",close)
 },[open])
 if(!actions.length)return <>{children}</>
 return <div className={"slideRow"+(hero?" slideHero":"")} ref={root} onKeyDown={e=>{if(e.key==="Escape")settle(false)}}>
  <div className="slideTray" aria-hidden={!open}>{actions.map(a=><button key={a.label} type="button" disabled={a.disabled||!open} onClick={()=>{settle(false);a.run()}}>{a.label}</button>)}</div>
  <motion.div className="slideFace" style={{x,touchAction:"pan-y"}} drag="x" dragConstraints={{left:-148,right:0}} dragElastic={0} dragMomentum={false}
   onDragStart={()=>{dragging.current=true}} onDragEnd={(_,d)=>{settle(d.velocity.x>350?false:d.velocity.x< -350||x.get() < -60);setTimeout(()=>dragging.current=false,120)}}
   onClickCapture={e=>{if(dragging.current||open){e.stopPropagation();e.preventDefault();if(!dragging.current)settle(false)}}}>
   {children}
   {!hero&&<button type="button" className="slideToggle" aria-expanded={open} aria-label={"Quick actions for "+name} onClick={()=>settle(true)}>•••</button>}
  </motion.div>
 </div>
}
