/**
 * 登录 / 注册 / 权限判断
 * 数据存储在 localStorage.users 里
 */

import { lsGet, lsSet, getRandomId } from './utils.js';

const STORAGE_KEY = 'users'; // 存放所有用户的 key
const SESSION_KEY = 'currentUser'; // 当前登录用户的 key

/* ====== 初始化：把 data/user.json 里数据同步到 localStorage ====== */
(function initDefaultUsers ()
{
    const defaultUsers = [
        { id: 1, role: 'admin', username: 'admin', password: '123456', phone: '13800000000' },
        { id: 2, role: 'user', username: 'alice', password: '123456', phone: '13900000001' },
        { id: 3, role: 'user', username: 'bob', password: '123456', phone: '13900000002' }
    ];
    if (!lsGet(STORAGE_KEY))
    {
        lsSet(STORAGE_KEY, defaultUsers);
    }
})();

/* ====== 注册 ====== */
export function register ({ username, password, phone })
{
    const users = lsGet(STORAGE_KEY);
    if (users.find(u => u.username === username))
    {
        return Promise.reject('用户名已存在');
    }
    const newUser = {
        id: getRandomId(),
        role: 'user', // 默认普通用户
        username,
        password,
        phone
    };
    users.unshift(newUser);
    lsSet(STORAGE_KEY, users);
    return Promise.resolve(newUser);
}

/* ====== 登录 ====== */
export function login (username, password)
{
    const users = lsGet(STORAGE_KEY);
    const user = users.find(u => u.username === username && u.password === password);
    if (user)
    {
        lsSet(SESSION_KEY, user);
        return Promise.resolve(user);
    }
    return Promise.reject('用户名或密码错误');
}

/* ====== 登出 ====== */
export function logout ()
{
    localStorage.removeItem(SESSION_KEY);
    return Promise.resolve();
}

/* ====== 当前登录信息 ====== */
export function getCurrentUser ()
{
    return lsGet(SESSION_KEY, null);
}

export function isLogin ()
{
    return !!getCurrentUser();
}

export function isAdmin ()
{
    const user = getCurrentUser();
    return user && user.role === 'admin';
}