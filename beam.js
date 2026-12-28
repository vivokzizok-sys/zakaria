import {createElement as h} from 'react'
import {createRoot} from 'react-dom/client'
import {BorderBeam} from 'border-beam'
export function beam(el){
 createRoot(el).render(h(BorderBeam,{size:'md',duration:5,colorVariant:'ocean'},h('div',{className:'beam-inner'})))
}
