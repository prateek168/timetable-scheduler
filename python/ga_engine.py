import json
import random
import copy
import sys

class GeneticAlgorithmScheduler:
    def __init__(self, data, config, population_size=100, max_generations=500, mutation_rate=0.15):
        self.courses = data['courses']
        self.rooms = config.get('rooms', data.get('rooms', []))
        self.selected_teachers = config.get('selectedTeachers', [c['teacher'] for c in self.courses])
        self.days = config.get('days', ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"])
        self.time_slots = config.get('timeSlots', [])
        self.lunch_start = config.get('lunchStart', '13:00')
        self.lunch_end = config.get('lunchEnd', '14:00')
        
        # Filter courses to only include selected teachers
        if self.selected_teachers:
            self.courses = [c for c in self.courses if c['teacher'] in self.selected_teachers]
        
        # Build timeslot objects
        self.timeslots = []
        for day in self.days:
            for slot in self.time_slots:
                slot_id = f"{day[:3]}-{slot['start']}"
                self.timeslots.append({
                    'id': slot_id,
                    'day': day,
                    'time': f"{slot['start']} - {slot['end']}",
                    'start': slot['start'],
                    'end': slot['end']
                })
        
        self.population_size = population_size
        self.max_generations = max_generations
        self.mutation_rate = mutation_rate
        
        self.population = []
        self.best_schedule = None
        self.best_fitness = -1
        self.best_conflicts = 999

    def generate_random_chromosome(self):
        chromosome = []
        for course in self.courses:
            gene = {
                'course': course,
                'room': random.choice(self.rooms),
                'timeslot': random.choice(self.timeslots)
            }
            chromosome.append(gene)
        return chromosome

    def initialize_population(self):
        for _ in range(self.population_size):
            self.population.append(self.generate_random_chromosome())

    def calculate_fitness(self, chromosome):
        score = 1000
        teacher_times = {}
        room_times = {}
        hard_conflicts = 0
        
        for gene in chromosome:
            t_id = gene['timeslot']['id']
            r_id = gene['room']['id']
            teacher = gene['course']['teacher']
            students = gene['course'].get('students', 0)
            room_cap = gene['room'].get('capacity', 999)
            
            # Hard: room double-booking
            rt_key = f"{r_id}_{t_id}"
            if rt_key in room_times:
                hard_conflicts += 1
            else:
                room_times[rt_key] = True
                
            # Hard: teacher double-booking
            tt_key = f"{teacher}_{t_id}"
            if tt_key in teacher_times:
                hard_conflicts += 1
            else:
                teacher_times[tt_key] = True
            
            # Hard: room capacity
            if students > room_cap:
                hard_conflicts += 1
                
        score -= hard_conflicts * 50
        
        # Soft: spread classes across days for each teacher
        teacher_day_counts = {}
        for gene in chromosome:
            teacher = gene['course']['teacher']
            day = gene['timeslot']['day']
            key = f"{teacher}"
            if key not in teacher_day_counts:
                teacher_day_counts[key] = {}
            teacher_day_counts[key][day] = teacher_day_counts[key].get(day, 0) + 1
        
        soft_penalty = 0
        for teacher, days in teacher_day_counts.items():
            counts = list(days.values())
            if counts:
                avg = sum(counts) / len(counts)
                for c in counts:
                    soft_penalty += abs(c - avg) * 2
        
        score -= soft_penalty
        
        return max(0, score), hard_conflicts, soft_penalty

    def select(self):
        tournament = random.sample(self.population, 3)
        tournament.sort(key=lambda x: self.calculate_fitness(x)[0], reverse=True)
        return tournament[0]

    def crossover(self, parent1, parent2):
        if len(parent1) <= 1:
            return copy.deepcopy(parent1), copy.deepcopy(parent2)
        point = random.randint(1, len(parent1) - 1)
        child1 = copy.deepcopy(parent1[:point]) + copy.deepcopy(parent2[point:])
        child2 = copy.deepcopy(parent2[:point]) + copy.deepcopy(parent1[point:])
        return child1, child2

    def mutate(self, chromosome):
        for i in range(len(chromosome)):
            if random.random() < self.mutation_rate:
                if random.random() < 0.5:
                    chromosome[i]['room'] = random.choice(self.rooms)
                else:
                    chromosome[i]['timeslot'] = random.choice(self.timeslots)
        return chromosome

    def run(self):
        if not self.timeslots or not self.courses or not self.rooms:
            return []
            
        self.initialize_population()
        
        stall_count = 0
        
        for generation in range(self.max_generations):
            population_fitness = [(chrom, self.calculate_fitness(chrom)) for chrom in self.population]
            population_fitness.sort(key=lambda x: x[1][0], reverse=True)
            
            current_best_fitness = population_fitness[0][1][0]
            current_best_conflicts = population_fitness[0][1][1]
            
            if current_best_conflicts == 0:
                self.best_schedule = population_fitness[0][0]
                self.best_fitness = current_best_fitness
                self.best_conflicts = 0
                break
                
            if current_best_fitness > self.best_fitness:
                self.best_schedule = population_fitness[0][0]
                self.best_fitness = current_best_fitness
                self.best_conflicts = current_best_conflicts
                stall_count = 0
            else:
                stall_count += 1
                
            if stall_count >= 30:
                break
                
            new_population = []
            elite_count = max(2, int(0.05 * self.population_size))
            for i in range(elite_count):
                new_population.append(copy.deepcopy(population_fitness[i][0]))
                
            while len(new_population) < self.population_size:
                parent1 = self.select()
                parent2 = self.select()
                
                if random.random() < 0.8:
                    child1, child2 = self.crossover(parent1, parent2)
                else:
                    child1, child2 = copy.deepcopy(parent1), copy.deepcopy(parent2)
                    
                child1 = self.mutate(child1)
                child2 = self.mutate(child2)
                
                new_population.append(child1)
                if len(new_population) < self.population_size:
                    new_population.append(child2)
                    
            self.population = new_population
            
        return self.best_schedule if self.best_schedule else []

def main():
    if len(sys.argv) != 3:
        print("Usage: python ga_engine.py <input_json> <output_json>")
        sys.exit(1)
        
    input_file = sys.argv[1]
    output_file = sys.argv[2]
    
    with open(input_file, 'r') as f:
        payload = json.load(f)
    
    data = payload.get('data', payload)
    config = payload.get('config', {})
    
    scheduler = GeneticAlgorithmScheduler(data, config)
    best_schedule = scheduler.run()
    
    formatted_schedule = []
    if best_schedule:
        for gene in best_schedule:
            formatted_schedule.append({
                "course_id": gene['course']['id'],
                "subject": gene['course']['subject'],
                "teacher": gene['course']['teacher'],
                "students": gene['course'].get('students', 0),
                "class_section": gene['course'].get('class_section', ''),
                "room_id": gene['room']['id'],
                "room_capacity": gene['room'].get('capacity', 0),
                "timeslot_id": gene['timeslot']['id'],
                "day": gene['timeslot']['day'],
                "time": gene['timeslot']['time'],
            })
    
    result = {
        "schedule": formatted_schedule,
        "metrics": {
            "hard_conflicts": scheduler.best_conflicts,
            "fitness_score": scheduler.best_fitness,
            "total_classes": len(formatted_schedule),
            "total_rooms_used": len(set(s['room_id'] for s in formatted_schedule)) if formatted_schedule else 0,
            "total_teachers": len(set(s['teacher'] for s in formatted_schedule)) if formatted_schedule else 0,
        }
    }
        
    with open(output_file, 'w') as f:
        json.dump(result, f, indent=4)

if __name__ == "__main__":
    main()
