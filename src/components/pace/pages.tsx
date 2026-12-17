import {useEffect,useState,type ReactNode} from "react"
import {ChevronLeft,ChevronRight} from "lucide-react"

const size=5
export function Pages<T>({items,label,children}:{items:T[];label:string;children:(rows:T[],offset:number)=>ReactNode}){
 const [index,set]=useState(0)
 const count=Math.ceil(items.length/size)
 const page=Math.max(0,Math.min(index,count-1))
 const offset=page*size
 useEffect(()=>{if(index!==page)set(page)},[page,index])
 return <>{children(items.slice(offset,offset+size),offset)}
 {count>1&&<div role="group" className="pageSteps" aria-label={label+" pages"}>
 <button aria-label={"Previous "+label} disabled={!page} onClick={()=>set(page-1)}><ChevronLeft size={16}/>Prev</button>
 <span aria-live="polite">{offset+1}–{Math.min(items.length,offset+size)} of {items.length}</span>
 <button aria-label={"Next "+label} disabled={page===count-1} onClick={()=>set(page+1)}>Next<ChevronRight size={16}/></button>
 </div>}</>
}
