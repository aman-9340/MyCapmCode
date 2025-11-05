using my.todo as db from '../db/schema';

service ToDoTaskService {
    entity Users as projection on db.Users;
    type UserDetails : {
        firstName : String;
        lastName  : String;
        address   : String;
        city      : String;
    };

    type ToDoWithUser : {
        userId    : Integer;
        id        : Integer;
        title     : String;
        completed : Boolean;
        user      : UserDetails;
    };
 
    function getToDos(id: Integer) returns array of ToDoWithUser;
    action createToDos(userId: Integer, title: String, completed: Boolean) returns ToDoWithUser;
}
