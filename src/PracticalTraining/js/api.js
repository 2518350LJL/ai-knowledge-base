/**
 * AJAX 读取本地 JSON 模拟接口
 * 所有方法返回 Promise
 */

/* ====== 工具：AJAX 读取本地文件 ====== */
function ajaxGet (url)
{
    return new Promise((resolve, reject) =>
    {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.onreadystatechange = () =>
        {
            if (xhr.readyState === 4)
            {
                if (xhr.status === 200 || xhr.status === 0)
                { // 本地 file:// 返回 0
                    try
                    {
                        resolve(JSON.parse(xhr.responseText));
                    }
                    catch (e)
                    {
                        reject('JSON 解析错误：' + e.message);
                    }
                }
                else
                {
                    reject('加载失败：' + xhr.status);
                }
            }
        };
        xhr.onerror = () => reject('网络错误');
        xhr.send();
    });
}

/* 统一延迟 200~500ms 模拟网络 */
function fakeDelay (data)
{
    return new Promise(resolve =>
    {
        setTimeout(() => resolve(data), 200 + Math.random() * 300);
    });
}

/* ====== 基础 CRUD ====== */
export const getUsers = () => ajaxGet('../data/user.json').then(fakeDelay);
export const getNovels = () => ajaxGet('../data/novels.json').then(fakeDelay);
export const getCollections = () => ajaxGet('../data/collections.json').then(fakeDelay);
export const getReviews = () => ajaxGet('../data/reviews.json').then(fakeDelay);

/* ====== 单条查询 ====== */
export const getNovelById = id =>
        getNovels().then(list => list.find(n => n.id === id));

export const getUserById = id =>
        getUsers().then(list => list.find(u => u.id === id));

/* ====== 关联查询 ====== */
export const getCollectionsByUser = userId =>
        getCollections().then(list => list.filter(c => c.userId === userId));

export const getReviewsByUser = userId =>
        getReviews().then(list => list.filter(r => r.userId === userId));

export const getReviewsByNovel = novelId =>
        getReviews().then(list => list.filter(r => r.novelId === novelId));

/* ====== 写操作（内存版） ====== */
export const addReview = review =>
{
    const reviews = JSON.parse(localStorage.getItem('reviews') || '[]');
    reviews.unshift({ id: Date.now(), ...review });
    localStorage.setItem('reviews', JSON.stringify(reviews));
    return Promise.resolve(reviews);
};

export const toggleCollection = (userId, novelId) =>
{
    const collections = JSON.parse(localStorage.getItem('collections') || '[]');
    const idx = collections.findIndex(c => c.userId === userId && c.novelId === novelId);
    if (idx === -1)
    {
        collections.unshift({ userId, novelId });
        localStorage.setItem('collections', JSON.stringify(collections));
        return Promise.resolve(true);   // 已收藏
    }
    else
    {
        collections.splice(idx, 1);
        localStorage.setItem('collections', JSON.stringify(collections));
        return Promise.resolve(false);  // 已取消
    }
};