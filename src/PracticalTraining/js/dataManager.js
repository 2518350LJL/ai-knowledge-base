/**
 * 统一数据管理
 * 内部调用 api.js，对外提供简洁 Promise 接口
 */

import * as api from './api.js';
import { deepClone } from './utils.js';

/* ====== 本地缓存 ====== */
const CACHE = {
    novels: null,          // 小说列表
    novelMap: null,        // id -> novel 映射
    reviewsByNovel: {},    // novelId -> reviews
    collectionsByUser: {}  // userId -> novelId[]
};

/* ====== 工具：构建映射 ====== */
function buildMap (list, key = 'id')
{
    return list.reduce((m, item) => ((m[item[key]] = item), m), {});
}

/* ====== 获取全部小说（带缓存） ====== */
export async function getAllNovels ()
{
    if (!CACHE.novels)
    {
        CACHE.novels = await api.getNovels();
        CACHE.novelMap = buildMap(CACHE.novels);
    }
    return deepClone(CACHE.novels);
}

/* ====== 获取单本小说 ====== */
export async function getNovelDetail (id)
{
    if (!CACHE.novelMap)
    {
        await getAllNovels();
    }
    return deepClone(CACHE.novelMap[id] || null);
}

/* ====== 获取用户个人信息 ====== */
export async function getProfile (userId)
{
    const [user, collections, reviews] = await Promise.all([
        api.getUserById(userId),
        api.getCollectionsByUser(userId),
        api.getReviewsByUser(userId)
    ]);

    // 补充小说信息
    if (!CACHE.novelMap)
    {
        await getAllNovels();
    }
    const addNovelInfo = arr =>
            arr.map(item => ({
                ...item,
                novel: deepClone(CACHE.novelMap[item.novelId])
            }));

    return {
        user: deepClone(user),
        collections: addNovelInfo(collections),
        reviews: addNovelInfo(reviews)
    };
}

/* ====== 收藏 / 取消收藏 ====== */
export async function toggleFavorite (userId, novelId)
{
    const added = await api.toggleCollection(userId, novelId);
    // 刷新缓存
    CACHE.collectionsByUser[userId] = null;
    return added;
}

/* ====== 提交评价 ====== */
export async function submitReview ({ userId, novelId, score, comment })
{
    const newReview = await api.addReview({
        userId,
        novelId,
        score,
        comment
    });
    // 刷新缓存
    CACHE.reviewsByNovel[novelId] = null;
    return newReview;
}