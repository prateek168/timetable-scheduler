import json
import random

def generate_mock_data():
    subjects = [
        "Data Structures and Algorithms", "Operating Systems", "Computer Networks", "Database Management Systems",
        "Theory of Computation", "Compiler Design", "Software Engineering", "Artificial Intelligence",
        "Machine Learning", "Cloud Computing", "Cryptography", "Internet of Things",
        "Web Technologies", "Computer Architecture", "Digital Logic Design", "Mathematics I",
        "Mathematics II", "Physics", "Chemistry", "English Communication",
        "Environmental Science", "Engineering Drawing", "Basic Electrical Engineering", "Basic Electronics Engineering",
        "Data Mining", "Big Data Analytics", "Cyber Security", "Blockchain Technology",
        "Natural Language Processing", "Computer Vision"
    ]

    teachers = [
        "Dr. Sharma", "Prof. Verma", "Dr. Singh", "Prof. Kumar", "Dr. Gupta",
        "Prof. Patel", "Dr. Reddy", "Prof. Rao", "Dr. Das", "Prof. Mishra",
        "Dr. Iyer", "Prof. Joshi", "Dr. Bhat", "Prof. Menon", "Dr. Nair",
        "Prof. Chatterjee", "Dr. Mukherjee", "Prof. Banerjee", "Dr. Bose", "Prof. Roy"
    ]

    rooms = [
        {"id": "R101", "capacity": 60}, {"id": "R102", "capacity": 60}, {"id": "R103", "capacity": 60},
        {"id": "R104", "capacity": 60}, {"id": "R105", "capacity": 60},
        {"id": "R201", "capacity": 100}, {"id": "R202", "capacity": 100},
        {"id": "R301", "capacity": 120}, {"id": "R302", "capacity": 120},
        {"id": "Lab1", "capacity": 40}, {"id": "Lab2", "capacity": 40}, {"id": "Lab3", "capacity": 40}
    ]

    # Generate 30-40 courses (a course is a subject taught by a specific teacher for a specific group of students)
    num_courses = random.randint(30, 40)
    
    courses = []
    for i in range(num_courses):
        course = {
            "id": f"C{i+1}",
            "subject": random.choice(subjects),
            "teacher": random.choice(teachers),
            "students": random.randint(30, 100) # Enrolled students
        }
        courses.append(course)

    # Time slots: 5 days a week, 6 slots a day
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    slots_per_day = [
        "09:00 - 10:00", "10:00 - 11:00", "11:00 - 12:00", 
        "12:00 - 13:00", "14:00 - 15:00", "15:00 - 16:00"
    ]
    
    timeslots = []
    for day in days:
        for slot in slots_per_day:
            timeslots.append({"id": f"{day[:3]}-{slot.split(' ')[0]}", "day": day, "time": slot})
``
    data = {
        "courses": courses,
        "rooms": rooms,
        "timeslots": timeslots
    }

    with open("../public/input_data.json", "w") as f:
        json.dump(data, f, indent=4)

if __name__ == "__main__":
    generate_mock_data()
    print("Mock data generated in public/input_data.json")
