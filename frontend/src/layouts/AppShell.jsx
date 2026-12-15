import { Suspense, useEffect,useState } from 'react'
import { Link,NavLink,Outlet,useLocation,useNavigate } from 'react-router-dom'
import { ArrowLeftRight,LayoutDashboard,LogOut,Menu,PanelLeftClose,PanelLeftOpen,Plus,UsersRound } from 'lucide-react'
import { Avatar,Brand,Dialog,GroupIcon,IconButton,Skeleton,ThemeSwitch } from '../components/ui'
import { useAuth } from '../providers/auth'
import { groupPath,useGroups } from '../lib/data'

const links=[['/app','Overview',LayoutDashboard],['/app/groups','Groups',UsersRound],['/app/settlements','Settlements',ArrowLeftRight]]
const key='splitmate-sidebar'
export default function AppShell(){
 const [collapsed,set]=useState(()=>localStorage.getItem(key)==='closed')
 const [open,show]=useState(false)
 const location=useLocation()
 const navigate=useNavigate()
 const {user,signOut}=useAuth()
 const groups=useGroups()
 useEffect(()=>{show(false)},[location])
 useEffect(()=>{
   const large=matchMedia('(min-width: 901px)')
   const close=()=>{if(large.matches)show(false)}
   large.addEventListener('change',close)
   return ()=>large.removeEventListener('change',close)
 },[])
 function toggle(){
   localStorage.setItem(key,collapsed?'open':'closed')
   set(!collapsed)
 }
 const nav=(mobile=false)=>{
   const mini=!mobile&&collapsed
   const recent=groups.data?.groups.filter(g=>!g.archived).slice(0,5)||[]
   return <div className="navigation" onClick={e=>{if(e.target.closest('a'))show(false)}}>
   {!mobile&&<div className="rail-head"><Brand to="/app"/><IconButton label={mini?'Expand sidebar':'Collapse sidebar'} onClick={toggle}>{mini?<PanelLeftOpen/>:<PanelLeftClose/>}</IconButton></div>}
   <nav aria-label="Workspace">
   {links.map(([to,text,Icon])=><NavLink end={to==='/app'} key={to} className="nav-item" aria-label={text} data-tip={mini?text:undefined} to={to}><Icon/><span>{text}</span></NavLink>)}
   </nav>
   {!mini&&<div className="shortcuts">
   <div className="pair"><h2>My groups</h2><Link className="icon-button" aria-label="Create a group" data-tip="New group" to="/app/groups?new=1"><Plus/></Link></div>
   {recent.map(g=><NavLink key={g._id} className="nav-item" to={groupPath(g)}><GroupIcon group={g}/><span>{g.name}</span></NavLink>)}
   {!recent.length&&<Link className="nav-item" to="/app/groups?new=1">Create a group</Link>}
   </div>}
   <div className="rail-bottom">
   <ThemeSwitch label={!mini}/>
   <button type="button" className="nav-item" aria-label="Sign out" data-tip={mini?'Sign out':undefined} onClick={()=>{signOut();navigate('/login',{replace:true})}}><LogOut/><span>Sign out</span></button>
   <NavLink to="/app/profile" aria-label={mini?"Profile":undefined} data-tip={mini?'Profile':undefined} className="nav-item profile-link">
   <Avatar user={user}/><span><span className="sr-only">Profile </span>{user.name}<small>{user.email}</small></span></NavLink></div></div>
 }
 return <div className={'shell '+(collapsed?'collapsed':'')}>
 <a className="skip" href="#content">Skip to content</a>
 <aside className="rail">{nav()}</aside>
 <header className="mobile-head"><IconButton label="Open menu" aria-expanded={open} onClick={()=>show(true)}><Menu/></IconButton><Brand to="/app"/><ThemeSwitch/></header>
 {open&&<Dialog drawer title="SplitMate" onClose={()=>show(false)}>{nav(true)}</Dialog>}
 <main id="content" className="content"><Suspense fallback={<Skeleton/>}><Outlet/></Suspense></main></div>
}
