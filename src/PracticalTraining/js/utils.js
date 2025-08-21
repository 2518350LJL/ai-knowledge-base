/**
 * 通用工具函数
 */

/* ====== localStorage 封装 ====== */
export const lsGet = (key, defaultValue = null) =>
{
    try
    {
        return JSON.parse(localStorage.getItem(key)) ?? defaultValue;
    }
    catch
    {
        return defaultValue;
    }
};
export const lsSet = (key, val) =>
{
    localStorage.setItem(key, JSON.stringify(val));
};

/* ====== 延迟 ====== */
export const sleep = (ms = 500) =>
        new Promise(resolve => setTimeout(resolve, ms));

/* ====== 表单校验 ====== */
export const validatePhone = str =>
        /^1[3-9]\d{9}$/.test(str);

export const validateEmail = str =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);

/* ====== 深拷贝 ====== */
export const deepClone = obj => JSON.parse(JSON.stringify(obj));

/* ====== 随机 ID ====== */
export const getRandomId = () =>
        Date.now().toString(36) + Math.random().toString(36).substr(2, 5);