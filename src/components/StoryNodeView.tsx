import { useEffect, useState } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Mountain, Plus, X, GitBranch, Link, Trash2, Lightbulb } from "lucide-react";
import type { StoryFlowNode } from "../types";
import { HERO_STAGES } from "../types";
import { useStoryStore } from "../store/useStoryStore";

export function StoryNodeView({id,data,selected}:NodeProps<StoryFlowNode>){
 const addChild=useStoryStore(s=>s.addChild),update=useStoryStore(s=>s.updateNodeContent),assignStage=useStoryStore(s=>s.assignStage),toggleBlocked=useStoryStore(s=>s.toggleWriterBlocked),deleteNode=useStoryStore(s=>s.deleteNode);
 const node=useStoryStore(s=>s.story.nodes.find(n=>n.id===id));const nodeCount=useStoryStore(s=>s.story.nodes.length);const isRoot=useStoryStore(s=>s.story.rootNodeId===id);
 const [content,setContent]=useState(data.content),[stageMenu,setStageMenu]=useState(false);
 useEffect(()=>setContent(data.content),[data.content]);
 const save=()=>update(id,content.trim());
 const action=(name:string)=>window.dispatchEvent(new CustomEvent("story:node-action",{detail:{action:name,id}}));
 return <article className={`story-node${selected?" is-selected":""}${data.isOnPath?" is-on-path":""}`} style={data.stageColor?{borderColor:data.stageColor,borderWidth:4}:undefined}>
  <Handle id="hierarchy-in" type="target" position={Position.Top} className="story-handle hierarchy-handle" /><Handle id="hierarchy-up-out" type="source" position={Position.Top} className="story-handle hierarchy-handle hierarchy-up-out" />
  <Handle id="narrative-left-in" type="target" position={Position.Left} className="story-handle narrative-handle" /><Handle id="narrative-left-out" type="source" position={Position.Left} className="story-handle narrative-handle narrative-left-source" />
  <div className="story-node-topline"><div className="story-node-kicker">STORY BEAT</div>{selected&&<div className="node-toolbar nodrag" aria-label="Selected node actions">
   <button type="button" title="Relationship link" aria-label="Relationship link" disabled={isRoot} onClick={e=>{e.stopPropagation();action("relationship");}}><GitBranch size={14}/></button>
   <button type="button" title="Narrative link" aria-label="Narrative link" disabled={nodeCount<2} onClick={e=>{e.stopPropagation();action("narrative");}}><Link size={14}/></button>
   <button type="button" title="Hero’s Journey" aria-label="Hero’s Journey" onClick={e=>{e.stopPropagation();setStageMenu(v=>!v);}}><Mountain size={15}/></button>
   <button type="button" className="node-delete" title="Delete beat and reconnect children" aria-label="Delete beat" onClick={e=>{e.stopPropagation();if(window.confirm(isRoot?"Delete the entire story?":"Delete this beat and reconnect its children to its parent?"))deleteNode(id);}}><Trash2 size={14}/></button>
  </div>}</div>
  {stageMenu&&<div className="node-stage-menu nodrag" onClick={e=>e.stopPropagation()}><div className="node-stage-menu-title">Hero's Journey</div>{HERO_STAGES.map((stage,index)=><button key={stage.id} type="button" onClick={()=>{assignStage(id,stage.id);setStageMenu(false);}}><span style={{background:stage.color}}>{index+1}</span>{stage.name}</button>)}{node?.heroJourneyStage&&<button className="remove-stage" type="button" onClick={()=>{assignStage(id,undefined);setStageMenu(false);}}><X size={12}/> Remove assignment</button>}</div>}
  <textarea className="story-node-input nodrag nowheel" value={content} onChange={e=>setContent(e.target.value)} onBlur={save} onKeyDown={e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){e.preventDefault();save();e.currentTarget.blur();}}} placeholder="Write what happens..." aria-label="Story beat text" rows={3}/>
  {selected&&<div className="story-node-actions nodrag"><button type="button" onClick={e=>{e.stopPropagation();addChild(id,"therefore");}}><Plus size={13}/> Before</button><button type="button" onClick={e=>{e.stopPropagation();addChild(id,"but");}}><Plus size={13}/> After</button><button type="button" title="Writer’s Block" onClick={e=>{e.stopPropagation();toggleBlocked(id);action("writer");}}><Lightbulb size={13}/> Writer’s Block</button></div>}
  <Handle id="hierarchy-out" type="source" position={Position.Bottom} className="story-handle hierarchy-handle" /><Handle id="hierarchy-down-in" type="target" position={Position.Bottom} className="story-handle hierarchy-handle hierarchy-down-in" />
  <Handle id="narrative-right-out" type="source" position={Position.Right} className="story-handle narrative-handle" /><Handle id="narrative-right-in" type="target" position={Position.Right} className="story-handle narrative-handle narrative-right-target" />
 </article>;
}
