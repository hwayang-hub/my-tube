const API_KEY = "AIzaSyDRDziKzrRlkRZRCKDuOoe6Z-doMQ1ZNnk";

const sidebarSubscriptions =
    document.querySelector("#sidebarSubscriptions");
const searchInput = document.querySelector("#searchInput");
const searchButton = document.querySelector("#searchButton");
const videoGrid = document.querySelector("#videoGrid");
const subscriptionList = document.querySelector("#subscriptionList");


// =====================================
// 저장된 데이터
// =====================================

let subscriptions =
    JSON.parse(localStorage.getItem("mytubeSubscriptions")) || [];

let watchHistory =
    JSON.parse(localStorage.getItem("mytubeHistory")) || [];

let interests =
    JSON.parse(localStorage.getItem("mytubeInterests")) || {};


// =====================================
// 데이터 저장
// =====================================

function saveData() {

    localStorage.setItem(
        "mytubeSubscriptions",
        JSON.stringify(subscriptions)
    );

    localStorage.setItem(
        "mytubeHistory",
        JSON.stringify(watchHistory)
    );

    localStorage.setItem(
        "mytubeInterests",
        JSON.stringify(interests)
    );
}


// =====================================
// 구독 목록 표시
// =====================================

function renderSubscriptions() {

    // 기존 구독 영역
    if (subscriptionList) {

        subscriptionList.innerHTML = "";

        if (subscriptions.length === 0) {

            subscriptionList.innerHTML =
                "<p>구독한 채널이 없습니다.</p>";

        } else {

            subscriptions.forEach(channel => {

                const item =
                    document.createElement("div");

                item.className =
                    "subscription-item";

                item.textContent =
                    "✓ " + channel;

                subscriptionList.appendChild(item);

            });
        }
    }


    // ==========================
    // 사이드바 구독 목록
    // ==========================

    if (!sidebarSubscriptions) return;

    sidebarSubscriptions.innerHTML = "";


    if (subscriptions.length === 0) {

        sidebarSubscriptions.innerHTML =
            "<p style='color:#777; padding:10px 15px; font-size:13px;'>구독 없음</p>";

        return;
    }


    subscriptions.forEach(channel => {

        const item =
            document.createElement("div");

        item.className =
            "sidebar-subscription";

        item.textContent =
            "● " + channel;

        item.addEventListener(
            "click",
            () => {

                searchVideos(channel);

            }
        );

        sidebarSubscriptions.appendChild(item);

    });
}

// =====================================
// 구독 / 구독 취소
// =====================================

function toggleSubscription(channel) {

    const index = subscriptions.indexOf(channel);

    if (index === -1) {

        subscriptions.push(channel);

    } else {

        subscriptions.splice(index, 1);
    }

    saveData();

    renderSubscriptions();
}


// =====================================
// 관심도 올리기
// =====================================

function increaseInterest(keyword) {

    if (!keyword) return;

    interests[keyword] =
        (interests[keyword] || 0) + 1;

    saveData();

    }
    // =====================================
// 추천 알고리즘
// =====================================

function getRecommendedKeyword() {

    // 관심 기록이 없으면 기본 추천
    if (Object.keys(interests).length === 0) {
        return "인기 유튜브 영상";
    }

    // 관심도가 높은 순서대로 정렬
    const sortedInterests =
        Object.entries(interests)
            .sort((a, b) => b[1] - a[1]);

    // 가장 관심도가 높은 검색어
    return sortedInterests[0][0];
}


// =====================================
// 영상 검색
// =====================================

async function searchVideos(keyword = null) {

    const searchKeyword =
        keyword !== null
            ? keyword
            : searchInput.value.trim();


    if (!searchKeyword) {

        alert("검색어를 입력해주세요!");

        return;
    }


    searchInput.value = searchKeyword;


    // 검색한 분야 관심도 증가
    increaseInterest(searchKeyword);


    const url =
        `https://www.googleapis.com/youtube/v3/search` +
        `?part=snippet` +
        `&q=${encodeURIComponent(searchKeyword)}` +
        `&type=video` +
        `&maxResults=12` +
        `&key=${API_KEY}`;


    try {

        videoGrid.innerHTML =
            "<p>영상을 불러오는 중...</p>";


        const response =
            await fetch(url);

        const data =
            await response.json();


        if (data.error) {

            console.error(data.error);

            videoGrid.innerHTML = `
                <p style="color:#ff4444;">
                    YouTube API 오류가 발생했습니다.<br>
                    ${data.error.message || ""}
                </p>
            `;

            return;
        }


        if (!data.items || data.items.length === 0) {

            videoGrid.innerHTML =
                "<p>검색 결과가 없습니다.</p>";

            return;
        }


        videoGrid.innerHTML = "";


        // =================================
        // 영상 카드
        // =================================

        data.items.forEach(video => {

            const videoId =
                video.id.videoId;

            const title =
                video.snippet.title;

            const channel =
                video.snippet.channelTitle;

            const thumbnail =
                video.snippet.thumbnails.high.url;


            const card =
                document.createElement("div");

            card.className =
                "video-card";


            const isSubscribed =
                subscriptions.includes(channel);


            card.innerHTML = `

                <img
                    src="${thumbnail}"
                    alt="${title}"
                >

                <h3 class="video-title">
                    ${title}
                </h3>

                <div class="channel-row">

                    <p class="channel">
                        ${channel}
                    </p>

                    <button class="subscribe-btn
                        ${isSubscribed ? "subscribed" : ""}">
                        ${isSubscribed
                            ? "구독 중 ✓"
                            : "구독"}
                    </button>

                </div>
            `;


            // =================================
            // 구독 버튼
            // =================================

            const subscribeButton =
                card.querySelector(".subscribe-btn");


            subscribeButton.addEventListener(
                "click",
                event => {

                    event.stopPropagation();

                    toggleSubscription(channel);

                    const subscribed =
                        subscriptions.includes(channel);

                    subscribeButton.textContent =
                        subscribed
                            ? "구독 중 ✓"
                            : "구독";

                    subscribeButton.classList.toggle(
                        "subscribed",
                        subscribed
                    );
                }
            );


            // =================================
            // 영상 클릭
            // =================================

            card.addEventListener(
                "click",
                () => {

                    // 관심도 증가
                    increaseInterest(channel);


                    // 시청 기록 저장
                    const historyItem = {

                        videoId: videoId,

                        title: title,

                        channel: channel,

                        thumbnail: thumbnail,

                        date: Date.now()
                    };


                    watchHistory =
                        watchHistory.filter(
                            item =>
                                item.videoId !== videoId
                        );


                    watchHistory.unshift(
                        historyItem
                    );


                    // 최대 50개
                    watchHistory =
                        watchHistory.slice(0, 50);


                    saveData();


                    // 플레이어
                    const playerModal =
                        document.getElementById(
                            "playerModal"
                        );

                    const youtubePlayer =
                        document.getElementById(
                            "youtubePlayer"
                        );

                    const playerTitle =
                        document.getElementById(
                            "playerTitle"
                        );

                    const playerChannel =
                        document.getElementById(
                            "playerChannel"
                        );


                    youtubePlayer.src =
    `https://www.youtube.com/embed/${videoId}?autoplay=1`;

playerTitle.textContent = title;
playerChannel.textContent = channel;


/* 현재 채널 구독 상태 */

const playerSubscribe =
    document.getElementById("playerSubscribe");

const subscribed =
    subscriptions.includes(channel);

playerSubscribe.textContent =
    subscribed ? "구독 중 ✓" : "구독";

playerSubscribe.classList.toggle(
    "subscribed",
    subscribed
);


/* 추천 영상 */

loadWatchRecommendations(searchKeyword);


playerModal.style.display = "flex";
                }
            );


            videoGrid.appendChild(card);

        });


    } catch (error) {

        console.error(error);

        videoGrid.innerHTML = `
            <p>
                인터넷 연결을 확인해주세요.
            </p>
        `;
    }
}


// =====================================
// 검색 버튼
// =====================================

searchButton.addEventListener(
    "click",
    () => {

        searchVideos();

    }
);


// =====================================
// Enter 검색
// =====================================

searchInput.addEventListener(
    "keydown",
    event => {

        if (event.key === "Enter") {

            searchVideos();

        }

    }
);


// =====================================
// 카테고리
// =====================================

const categoryButtons =
    document.querySelectorAll("nav button");


const categories = {

    "전체": "인기 유튜브 영상",

    "음악": "최신 인기 음악",

    "게임": "최신 인기 게임",

    "뉴스": "최신 뉴스",

    "영화": "최신 영화",

    "스포츠": "최신 스포츠"

};


categoryButtons.forEach(button => {

    button.addEventListener(
        "click",
        () => {

            const category =
                button.textContent.trim();

            const keyword =
                categories[category];


            if (keyword) {

                searchVideos(keyword);

            }

        }
    );

});


// =====================================
// 플레이어 닫기
// =====================================

const closePlayer =
    document.getElementById(
        "closePlayer"
    );

const playerModal =
    document.getElementById(
        "playerModal"
    );

const youtubePlayer =
    document.getElementById(
        "youtubePlayer"
    );


closePlayer.addEventListener(
    "click",
    () => {

        playerModal.style.display =
            "none";

        youtubePlayer.src = "";

    }
);


// =====================================
// 플레이어 바깥쪽 클릭
// =====================================

playerModal.addEventListener(
    "click",
    event => {

        if (event.target === playerModal) {

            playerModal.style.display =
                "none";

            youtubePlayer.src = "";
        }

    }
);


// =====================================
// 처음 접속
// =====================================

window.addEventListener("load", () => {

    const recommendedKeyword =
        getRecommendedKeyword();

    searchVideos(recommendedKeyword);

});

// =====================================
// 사이드바 메뉴
// =====================================

const sidebarItems =
    document.querySelectorAll(".sidebar-item");


sidebarItems.forEach(item => {

    item.addEventListener(
        "click",
        () => {

            // 현재 선택 표시
            sidebarItems.forEach(
                button => {
                    button.classList.remove("active");
                }
            );

            item.classList.add("active");


            const page =
                item.dataset.page;


            // 홈
            if (page === "home") {

                searchVideos("인기 유튜브 영상");

            }


            // 인기
            else if (page === "popular") {

                searchVideos("유튜브 인기 영상");

            }


            // 구독
            else if (page === "subscriptions") {

                if (subscriptions.length === 0) {

                    alert("구독한 채널이 없습니다.");

                } else {

                    searchVideos(
                        subscriptions.join(" ")
                    );

                }

            }


            // 시청 기록
            else if (page === "history") {

                showHistory();

            }


            // 좋아요
            else if (page === "liked") {

                alert("좋아요 기능은 다음 단계에서 추가할게!");

            }


            // 나중에 볼 동영상
            else if (page === "later") {

                alert("나중에 볼 동영상 기능은 다음 단계에서 추가할게!");

            }

        }
    );

});
// =====================================
// 시청 기록
// =====================================

function showHistory() {

    if (watchHistory.length === 0) {

        videoGrid.innerHTML = `
            <p>아직 시청한 영상이 없습니다.</p>
        `;

        return;
    }
    videoGrid.innerHTML = "";


    watchHistory.forEach(video => {

        const card =
            document.createElement("div");

        card.className =
            "video-card";


        card.innerHTML = `

            <img
                src="${video.thumbnail}"
                alt="${video.title}"
            >

            <h3 class="video-title">
                ${video.title}
            </h3>

            <p class="channel">
                ${video.channel}
            </p>
        `;
        card.addEventListener
            "click",
            () => {

                const playerModal =
                    document.getElementById(
                        "playerModal"
                    );

                youtubePlayer.src =
                    `https://www.youtube.com/embed/${video.videoId}?autoplay=1`;

                document.getElementById(
                    "playerTitle"
                ).textContent = video.title;

                document.getElementById(
                    "playerChannel"
                ).textContent = video.channel;

                playerModal.style.display =
                    "flex";

            }});
        //

        videoGrid.appendChild(card);

    }
// =====================================
// 영상 시청 화면 추천 영상
// =====================================

async function loadWatchRecommendations(keyword) {

    const recommendBox =
        document.getElementById("watchRecommendations");

    if (!recommendBox) return;

    recommendBox.innerHTML =
        "<p style='color:#777;'>추천 영상을 불러오는 중...</p>";


    const url =
        `https://www.googleapis.com/youtube/v3/search` +
        `?part=snippet` +
        `&q=${encodeURIComponent(keyword)}` +
        `&type=video` +
        `&maxResults=6` +
        `&key=${API_KEY}`;


    try {

        const response =
            await fetch(url);

        const data =
            await response.json();


        if (!data.items) {
            recommendBox.innerHTML =
                "<p>추천 영상이 없습니다.</p>";
            return;
        }


        recommendBox.innerHTML = "";


        data.items.forEach(video => {

            const videoId =
                video.id.videoId;

            const title =
                video.snippet.title;

            const channel =
                video.snippet.channelTitle;

            const thumbnail =
                video.snippet.thumbnails.medium.url;


            const item =
                document.createElement("div");

            item.className =
                "recommend-item";


            item.innerHTML = `

                <img
                    src="${thumbnail}"
                    alt="${title}"
                >

                <div class="recommend-info">

                    <div class="recommend-title">
                        ${title}
                    </div>

                    <div class="recommend-channel">
                        ${channel}
                    </div>

                </div>

            `;


            item.addEventListener("click", () => {

                const youtubePlayer =
                    document.getElementById(
                        "youtubePlayer"
                    );

                youtubePlayer.src =
                    `https://www.youtube.com/embed/${videoId}?autoplay=1`;


                document.getElementById(
                    "playerTitle"
                ).textContent = title;


                document.getElementById(
                    "playerChannel"
                ).textContent = channel;


                /* 시청 기록 */

                const historyItem = {

                    videoId: videoId,

                    title: title,

                    channel: channel,

                    thumbnail: thumbnail,

                    date: Date.now()

                };


                watchHistory =
                    watchHistory.filter(
                        item =>
                            item.videoId !== videoId
                    );


                watchHistory.unshift(
                    historyItem
                );


                watchHistory =
                    watchHistory.slice(0, 50);


                saveData();


                /* 새로운 추천 */

                loadWatchRecommendations(channel);

            });


            recommendBox.appendChild(item);

        });

    } catch (error) {

        console.error(error);

        recommendBox.innerHTML =
            "<p>추천 영상을 불러오지 못했습니다.</p>";
    }
}
document.getElementById("homeLogo").addEventListener("click", function () {
    window.location.href = "index.html";
});
document.querySelector('.logo').addEventListener('click', function () {
    document.getElementById('playerModal').style.display = 'none';

    document.body.classList.remove('watching');

    document.getElementById('youtubePlayer').src = '';

    window.scrollTo(0, 0);
});
// =====================================
// API 없이 테스트 영상 재생
// =====================================

function playTestVideo() {

    const playerModal =
        document.getElementById("playerModal");

    const youtubePlayer =
        document.getElementById("youtubePlayer");

    const playerTitle =
        document.getElementById("playerTitle");

    const playerChannel =
        document.getElementById("playerChannel");

    // 테스트용 YouTube 영상
    const videoId = "dQw4w9WgXcQ";

    youtubePlayer.src =
        `https://www.youtube.com/embed/${videoId}?autoplay=1`;

    playerTitle.textContent =
        "YouTube 테스트 영상";

    playerChannel.textContent =
        "YouTube";

    playerModal.style.display = "flex";
}
