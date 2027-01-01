import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom'
import Home from './Components/Home'
import Watch from './Components/Watch'
import Trending from './Components/Trending'
import Schedule from './Components/Schedule'
import History from './Components/History'
import ScrollProgress from './Components/ScrollProgress'
import Footer from './Components/Footer'
import AdvancedSearch from './Components/AdvancedSearch'
import AnimeDetails from './Components/AnimeDetails'
import { installAdultFilter } from './utils/contentFilter'

// Remove adult anime from every API response before the pages use it
installAdultFilter();

// Shared wrapper so the scroll progress bar appears on every page
function Layout(){
  return(
    <>
    <ScrollProgress/>
    <Outlet/>
    <Footer/>
    </>
  )
}

const root = createBrowserRouter([
  {
    element:<Layout/>,
    children:[
  {
    path:"/",
    element:<Home/>
  },
  {
    path:"/watch/:id",
    element:<Watch/>
  },
  {
    path:"/trending",
    element:<Trending/>
  },
  {
    path:"/schedule",
    element:<Schedule/>
  },
  {
    path:"/history",
    element:<History/>
  },
  {
    path:"/search",
    element:<AdvancedSearch/>
  },
  {
    path:"/anime/:id",
    element:<AnimeDetails/>
  }
 ]
}
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={root}/>
  </StrictMode>,
)