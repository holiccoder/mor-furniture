document.addEventListener('DOMContentLoaded', function () {
  var cards = document.querySelectorAll('.store-comment .store-comment-section .comment-card');
  cards.forEach(function(card){
    var content = card.querySelector('.comment-content');
    if (!content) return;
    var p = content.querySelector('p');
    if (!p) return;

    // create toggle button
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'comment-see-more';
    btn.textContent = '...see More';

    // append to content wrapper, not inside p
    content.appendChild(btn);

    // only show button when text overflows the clamped height
    function updateVisibility(){
      // briefly remove clamp to measure natural height? No — compare scrollHeight vs clientHeight
      if (p.scrollHeight > p.clientHeight + 1) {
        btn.style.display = 'inline-block';
      } else {
        btn.style.display = 'none';
      }
    }

    // toggle expand/collapse
    btn.addEventListener('click', function(){
      var expanded = content.classList.toggle('is-expanded');
      btn.textContent = expanded ? 'see Less' : 'see More';
    });

    // run after fonts/images load to ensure accurate measurements
    window.setTimeout(updateVisibility, 50);
    window.addEventListener('resize', updateVisibility);
  });
});
