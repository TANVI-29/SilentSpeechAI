rooms = {}


def create_room(room_id):
    rooms[room_id] = {
        "participants": []
    }


def room_exists(room_id):
    return room_id in rooms


def join_room(room_id, participant_id):
    if room_id not in rooms:
        return False

    if len(rooms[room_id]["participants"]) >= 2:
        return False

    rooms[room_id]["participants"].append(participant_id)
    return True


def get_room(room_id):
    return rooms.get(room_id)