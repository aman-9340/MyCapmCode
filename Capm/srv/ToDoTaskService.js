const cds = require("@sap/cds");

module.exports = async function () {
    const apiConnect = await cds.connect.to("jsonplaceholder");

    this.on("getToDos", async (req) => {
        const endPoint = req.data.id ? `/todos/${req.data.id}` : `/todos`;
        const todos = await apiConnect.tx(req).get(endPoint);

        const users = await cds.tx(req).run(
            SELECT.from("my.todo.Users")
        );

        return todos.map(todo => {
            const user = users.find(u => u.userId === todo.userId) || {};
            return { ...todo, user };
        });
    });


    this.on("createToDos", async (req) => {
        const newTodo = await apiConnect.tx(req).post("/todos", req.data);

        const user = await cds.tx(req).run(
            SELECT.one.from("my.todo.Users").where({ userId: newTodo.userId })
        );

        return { ...newTodo, user };
    });
};
