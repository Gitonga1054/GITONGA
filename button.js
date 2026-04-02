let mySidebarOpen = false;

//wait till page content is fully loaded
document.addEventListener("DOMContentLoaded", () =>
        //select menu button
        {
            const menuBtn = document.querySelector(".menu-btn");
            //select side bar
            const sidebar = document.getElementById("mySidebar");
            const closeBtn = document.getElementById("closeBtn");
            const mainContent = document.getElementById("mainContent");

            const sidebarWidth = "250px";

            //open button

            menuBtn.addEventListener("click", () => {

                sidebar.style.width = sidebarWidth;
                menuBtn.style.display = "none";
                mainContent.style.marginLeft = sidebarWidth;

            });

            //close button
            closeBtn.addEventListener("click", () => {
                sidebar.style.width = "0";
                menuBtn.style.display = "inline-block";
                mainContent.style.marginLeft = "0";
            });
        })
    /*
       // to be able to close and open side bar toogle effect
        menuBtn.addEventListener("click", () => {
            if (mySidebarOpen) {
                sidebar.style.width = "0";
                menuBtn.style.display = "inline-block";
            } else {
                sidebar.style.width = "200px";
                menuBtn.style.display = "none"
            }
            mySidebarOpen = !mySidebarOpen;

        });
    }
)*/