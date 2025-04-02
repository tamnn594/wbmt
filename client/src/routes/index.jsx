import App from '../App';
import Admin from '../Pages/Admin/Index';
import Cart from '../Pages/Cart/Cart';
import DetailProduct from '../Pages/DetailProduct/DetailProduct';
import ForgotPassword from '../Pages/ForgotPassword/ForgotPassword';
import LoginUser from '../Pages/LoginUser/LoginUser';
import RegisterUser from '../Pages/Register/RegisterUser';
export const publicRoutes = [
    { path: '/', component: <App /> },
    { path: '/admin', component: <Admin /> },
    { path: '/login', component: <LoginUser /> },
    { path: '/register', component: <RegisterUser /> },
    { path: '/forgot-password', component: <ForgotPassword /> },
    { path: '/products/:id', component: <DetailProduct /> },
    { path: '/cart', component: <Cart /> },
];
