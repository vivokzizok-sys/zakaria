import {initializeApp} from 'firebase/app'
import {getFirestore,collection,getDocs,doc,getDoc,setDoc,deleteDoc,serverTimestamp} from 'firebase/firestore/lite'
import {config} from './shared.js'
export const app=initializeApp(config)
const db=getFirestore(app)
const items=collection(db,'projects'),profile=doc(db,'site','profile')
export async function read(){
 const [rows,settings]=await Promise.all([getDocs(items),getDoc(profile)])
 return {projects:rows.docs.map(row=>({...row.data(),id:row.id})).sort((a,b)=>b.updated.seconds-a.updated.seconds),contact:settings.data()?.contact}
}
export const save=(id,fields)=>setDoc(id?doc(items,id):doc(items),{...fields,updated:serverTimestamp()})
export const remove=id=>deleteDoc(doc(items,id))
export const setContact=contact=>setDoc(profile,{contact})
