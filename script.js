const board = document.querySelector('.board');
const cols = Math.floor(board.clientWidth/10);
const rows = Math.floor(board.clientHeight/10);
const blocks=[];
const snake=[
    //first element is snake head
    {x:0,y:2},
    {x:0,y:1},
    {x:0,y:0},
];
let food = null;
let direction = "right";
let score = 0;
document.addEventListener("keydown", (e) => {

    const moves = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right"
    };

    const opposite = {
        up: "down",
        down: "up",
        left: "right",
        right: "left"
    };

    const next = moves[e.key];

    if(next && opposite[direction] !== next) {
        direction = next;
    }

});
for(let i=0;i<rows;i++){
    for(let j=0;j<cols;j++){
        const block = document.createElement('div')
        //block.innerText = `${i} ${j}`;
        block.classList.add('block');
        board.appendChild(block);
        blocks[`${i} ${j}`]=block;
    }
}
function render(){
    snake.forEach((seg)=>{
        const segment = blocks[`${seg.x} ${seg.y}`] 
        segment.classList.add('fill');
    })
}
function set_direction(head){
    snake.unshift(head);
    const tail = snake.at(-1);
    const segment = blocks[`${tail.x} ${tail.y}`] 
    render();
    segment.classList.remove('fill');
    snake.pop();
}
function render_snake(){
    const h = snake[0].x;
    const v = snake[0].y;
    if(direction === "right"){ 
        const head = {x:h,y:v+1};
        set_direction(head);
    } 
    if(direction === "left"){  
        const head = {x:h,y:v-1};
        set_direction(head);
    }
    if(direction === "down"){     
        const head = {x:h+1,y:v};
        set_direction(head);
    } 
    if(direction === "up"){       
        const head = {x:h-1,y:v};
        set_direction(head);
    }

    generateFood();
    eatFood();
}
function generateFood(){
    if(food === null){
        let x_cod = Math.floor(Math.random() * rows);
        let y_cod = Math.floor(Math.random() * cols);
        food = {x:x_cod,y:y_cod};
        const segment = blocks[`${food.x} ${food.y}`] 
        segment.classList.add('food');
    }
}
function eatFood(){

    if(  snake[0].x === food.x &&
        snake[0].y === food.y)
        {

        score++;
        document.querySelector('#score').innerText = score;
        const segment = blocks[`${food.x} ${food.y}`] 
        segment.classList.remove('food');

        const tail = snake.at(-1);

        snake.push({
            x: tail.x,
            y: tail.y
        });

        food = null;
    }
}
setInterval(render_snake,150);

